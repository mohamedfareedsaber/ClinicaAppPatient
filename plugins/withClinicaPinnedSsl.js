const fs = require("node:fs");
const { isIP } = require("node:net");
const path = require("node:path");
const {
  withDangerousMod,
  withMainApplication,
} = require("@expo/config-plugins");

function normalizeFingerprint(value) {
  return String(value || "")
    .replace(/[^a-fA-F0-9]/g, "")
    .toUpperCase();
}

function validateOptions(props = {}) {
  const host = String(props.host || "").trim();
  const certificateSha1 = normalizeFingerprint(props.certificateSha1);

  if (isIP(host) !== 4) {
    throw new Error(
      `withClinicaPinnedSsl: host must be a valid IPv4 address: ${host || "<missing>"}`,
    );
  }
  if (!/^[A-F0-9]{40}$/.test(certificateSha1)) {
    throw new Error(
      "withClinicaPinnedSsl: certificateSha1 must contain 40 hexadecimal characters",
    );
  }

  return { host, certificateSha1 };
}

function createKotlinSource(packageName, host, certificateSha1) {
  return `package ${packageName}

import com.facebook.react.modules.network.OkHttpClientFactory
import com.facebook.react.modules.network.OkHttpClientProvider
import java.security.KeyStore
import java.security.MessageDigest
import java.security.cert.CertificateException
import java.security.cert.X509Certificate
import javax.net.ssl.HttpsURLConnection
import javax.net.ssl.SSLContext
import javax.net.ssl.SSLSession
import javax.net.ssl.TrustManagerFactory
import javax.net.ssl.X509TrustManager

/**
 * Narrow compatibility bridge for the configured Clinica API certificate.
 *
 * The exception applies only when both the API IPv4 host and the exact pinned
 * certificate match. Normal Android certificate and hostname validation stays
 * enabled for every other HTTPS host used by the application.
 *
 * Regenerate the native app after changing the certificate fingerprint.
 */
object ClinicaPinnedSsl {
    private const val API_HOST = "${host}"
    private const val CERTIFICATE_SHA1 = "${certificateSha1}"

    @JvmStatic
    fun install() {
        val systemTrustManager = createSystemTrustManager()

        val pinnedTrustManager = object : X509TrustManager {
            override fun checkClientTrusted(
                chain: Array<out X509Certificate>?,
                authType: String?,
            ) {
                systemTrustManager.checkClientTrusted(chain, authType)
            }

            override fun checkServerTrusted(
                chain: Array<out X509Certificate>?,
                authType: String?,
            ) {
                try {
                    systemTrustManager.checkServerTrusted(chain, authType)
                    return
                } catch (systemError: CertificateException) {
                    if (chain.isNullOrEmpty() || !matchesPinnedCertificate(chain.first())) {
                        throw systemError
                    }
                }
            }

            override fun getAcceptedIssuers(): Array<X509Certificate> =
                systemTrustManager.acceptedIssuers
        }

        val sslContext = SSLContext.getInstance("TLS").apply {
            init(null, arrayOf(pinnedTrustManager), null)
        }
        val defaultHostnameVerifier = HttpsURLConnection.getDefaultHostnameVerifier()

        OkHttpClientProvider.setOkHttpClientFactory(
            OkHttpClientFactory {
                OkHttpClientProvider.createClientBuilder()
                    .sslSocketFactory(sslContext.socketFactory, pinnedTrustManager)
                    .hostnameVerifier { hostname, session ->
                        if (hostname.equals(API_HOST, ignoreCase = true)) {
                            sessionHasPinnedCertificate(session)
                        } else {
                            defaultHostnameVerifier.verify(hostname, session)
                        }
                    }
                    .build()
            },
        )
    }

    private fun createSystemTrustManager(): X509TrustManager {
        val factory = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm())
        factory.init(null as KeyStore?)
        return factory.trustManagers
            .filterIsInstance<X509TrustManager>()
            .firstOrNull()
            ?: error("No Android X509TrustManager is available")
    }

    private fun sessionHasPinnedCertificate(session: SSLSession): Boolean =
        try {
            session.peerCertificates
                .filterIsInstance<X509Certificate>()
                .firstOrNull()
                ?.let(::matchesPinnedCertificate)
                ?: false
        } catch (_: Exception) {
            false
        }

    private fun matchesPinnedCertificate(certificate: X509Certificate): Boolean {
        val digest = MessageDigest.getInstance("SHA-1").digest(certificate.encoded)
        val fingerprint = digest.joinToString(separator = "") { byte ->
            "%02X".format(byte.toInt() and 0xFF)
        }
        return fingerprint.equals(CERTIFICATE_SHA1, ignoreCase = true)
    }
}
`;
}

function injectInstallCall(source, language) {
  if (source.includes("ClinicaPinnedSsl.install()")) {
    return source;
  }

  if (language === "java") {
    const next = source.replace(
      /super\.onCreate\(\);/,
      "super.onCreate();\n    ClinicaPinnedSsl.install();",
    );
    if (next === source) {
      throw new Error(
        "withClinicaPinnedSsl: could not find super.onCreate(); in MainApplication.java",
      );
    }
    return next;
  }

  const next = source.replace(
    /super\.onCreate\(\)/,
    "super.onCreate()\n    ClinicaPinnedSsl.install()",
  );
  if (next === source) {
    throw new Error(
      "withClinicaPinnedSsl: could not find super.onCreate() in MainApplication.kt",
    );
  }
  return next;
}

function withClinicaPinnedSsl(config, props = {}) {
  const { host, certificateSha1 } = validateOptions(props);

  config = withMainApplication(config, (nextConfig) => {
    nextConfig.modResults.contents = injectInstallCall(
      nextConfig.modResults.contents,
      nextConfig.modResults.language,
    );
    return nextConfig;
  });

  config = withDangerousMod(config, [
    "android",
    async (nextConfig) => {
      const packageName = nextConfig.android?.package;
      if (!packageName) {
        throw new Error(
          "withClinicaPinnedSsl: expo.android.package is required",
        );
      }

      const packageDirectory = packageName.replace(/\./g, path.sep);
      const destinationDirectory = path.join(
        nextConfig.modRequest.platformProjectRoot,
        "app",
        "src",
        "main",
        "java",
        packageDirectory,
      );
      const destinationFile = path.join(
        destinationDirectory,
        "ClinicaPinnedSsl.kt",
      );

      fs.mkdirSync(destinationDirectory, { recursive: true });
      fs.writeFileSync(
        destinationFile,
        createKotlinSource(packageName, host, certificateSha1),
        "utf8",
      );

      return nextConfig;
    },
  ]);

  return config;
}

module.exports = withClinicaPinnedSsl;
module.exports._internal = {
  createKotlinSource,
  injectInstallCall,
  normalizeFingerprint,
  validateOptions,
};
