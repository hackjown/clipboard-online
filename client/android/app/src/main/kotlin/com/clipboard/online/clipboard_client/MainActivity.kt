package com.clipboard.online.clipboard_client

import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.chinese.ChineseTextRecognizerOptions
import io.flutter.embedding.android.FlutterFragmentActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.File

class MainActivity : FlutterFragmentActivity() {
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        val messenger = flutterEngine.dartExecutor.binaryMessenger

        // 打开方式 / 安装 APK
        MethodChannel(messenger, "clipboard/open_with").setMethodCallHandler { call, result ->
            if (call.method != "open") {
                result.notImplemented(); return@setMethodCallHandler
            }
            val path = call.argument<String>("path")
            val mime = call.argument<String>("mime") ?: "application/octet-stream"
            if (path == null) {
                result.success(mapOf("status" to "error", "message" to "缺少文件路径")); return@setMethodCallHandler
            }
            result.success(openWith(File(path), mime))
        }

        // 本地文字识别（与 iOS Vision 同一通道；ML Kit 中文模型随包离线）
        MethodChannel(messenger, "clipboard/vision_ocr").setMethodCallHandler { call, result ->
            when (call.method) {
                "isSupported" -> result.success(true)
                "recognizeText" -> {
                    val path = call.argument<String>("path")
                    if (path == null) {
                        result.error("invalid_args", "Missing image path", null); return@setMethodCallHandler
                    }
                    try {
                        val image = InputImage.fromFilePath(this, Uri.fromFile(File(path)))
                        val recognizer = TextRecognition.getClient(ChineseTextRecognizerOptions.Builder().build())
                        recognizer.process(image)
                            .addOnSuccessListener { text ->
                                val lines = text.textBlocks.flatMap { b -> b.lines.map { it.text } }
                                result.success(mapOf("text" to lines.joinToString("\n"), "lines" to lines))
                                recognizer.close()
                            }
                            .addOnFailureListener { e ->
                                result.error("ocr_error", e.message, null)
                                recognizer.close()
                            }
                    } catch (e: Exception) {
                        result.error("load_failed", e.message, null)
                    }
                }
                else -> result.notImplemented()
            }
        }
    }

    private fun openWith(file: File, mime: String): Map<String, Any?> {
        if (!file.exists()) return mapOf("status" to "error", "message" to "文件不存在")
        val isApk = mime == "application/vnd.android.package-archive" || file.name.lowercase().endsWith(".apk")
        if (isApk && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !packageManager.canRequestPackageInstalls()) {
            try {
                startActivity(
                    Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName"))
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                )
            } catch (_: Exception) {}
            return mapOf("status" to "need_install_permission")
        }
        return try {
            val uri = FileProvider.getUriForFile(this, "$packageName.openwith", file)
            val type = if (isApk) "application/vnd.android.package-archive" else mime
            val view = Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, type)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
            if (isApk) {
                startActivity(view)
            } else {
                // 具体类型没有应用时退回 */*，让用户自己挑（如 CAD 看图类 App 未注册 dwg 类型）
                val target = if (view.resolveActivity(packageManager) != null) view
                else Intent(Intent.ACTION_VIEW).setDataAndType(uri, "*/*")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                startActivity(Intent.createChooser(target, "打开方式").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            }
            mapOf("status" to "ok")
        } catch (e: ActivityNotFoundException) {
            mapOf("status" to "no_app")
        } catch (e: Exception) {
            mapOf("status" to "error", "message" to (e.message ?: e.toString()))
        }
    }
}
