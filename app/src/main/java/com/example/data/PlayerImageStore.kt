package com.example.data

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.ConcurrentHashMap

/**
 * Persists user-picked player photos inside internal app storage so they never require
 * broad storage permissions and always survive app restarts or gallery deletions.
 */
object PlayerImageStore {
    private const val DIR_NAME = "player_images"
    private const val MAX_DIM_PX = 512
    private val cache = ConcurrentHashMap<String, ImageBitmap>()

    private fun imageDir(context: Context): File =
        File(context.filesDir, DIR_NAME).apply { if (!exists()) mkdirs() }

    suspend fun savePlayerImage(
        context: Context,
        playerId: String,
        sourceUri: Uri
    ): String? = withContext(Dispatchers.IO) {
        runCatching {
            val resolver = context.contentResolver
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            resolver.openInputStream(sourceUri)?.use { BitmapFactory.decodeStream(it, null, bounds) }

            val sampleSize = calculateInSampleSize(bounds.outWidth, bounds.outHeight, MAX_DIM_PX, MAX_DIM_PX)
            val decodeOpts = BitmapFactory.Options().apply { inSampleSize = sampleSize }
            val decoded = resolver.openInputStream(sourceUri)?.use {
                BitmapFactory.decodeStream(it, null, decodeOpts)
            } ?: return@runCatching null

            val scaled = scaleDownIfNeeded(decoded, MAX_DIM_PX)
            val safeId = playerId.replace(Regex("[^a-zA-Z0-9_-]"), "_")
            val destFile = File(imageDir(context), "${safeId}_${System.currentTimeMillis()}.jpg")
            FileOutputStream(destFile).use { out ->
                scaled.compress(Bitmap.CompressFormat.JPEG, 88, out)
            }
            if (scaled !== decoded) decoded.recycle()
            cache[destFile.absolutePath] = scaled.asImageBitmap()
            destFile.absolutePath
        }.getOrNull()
    }

    suspend fun loadBitmap(path: String?): ImageBitmap? = withContext(Dispatchers.IO) {
        if (path.isNullOrBlank()) return@withContext null
        cache[path]?.let { return@withContext it }
        runCatching {
            val file = File(path)
            if (!file.exists()) return@runCatching null
            val bmp = BitmapFactory.decodeFile(file.absolutePath) ?: return@runCatching null
            bmp.asImageBitmap().also { cache[path] = it }
        }.getOrNull()
    }

    fun getCachedBitmap(path: String?): ImageBitmap? =
        if (path.isNullOrBlank()) null else cache[path]

    suspend fun deleteImage(path: String?) = withContext(Dispatchers.IO) {
        if (path.isNullOrBlank()) return@withContext
        cache.remove(path)
        runCatching { File(path).delete() }
    }

    private fun calculateInSampleSize(width: Int, height: Int, reqW: Int, reqH: Int): Int {
        var inSampleSize = 1
        if (height > reqH || width > reqW) {
            val halfH = height / 2
            val halfW = width / 2
            while ((halfH / inSampleSize) >= reqH && (halfW / inSampleSize) >= reqW) {
                inSampleSize *= 2
            }
        }
        return inSampleSize.coerceAtLeast(1)
    }

    private fun scaleDownIfNeeded(bitmap: Bitmap, maxDim: Int): Bitmap {
        val w = bitmap.width
        val h = bitmap.height
        if (w <= maxDim && h <= maxDim) return bitmap
        val ratio = minOf(maxDim.toFloat() / w, maxDim.toFloat() / h)
        val targetW = (w * ratio).toInt().coerceAtLeast(1)
        val targetH = (h * ratio).toInt().coerceAtLeast(1)
        return Bitmap.createScaledBitmap(bitmap, targetW, targetH, true)
    }
}
