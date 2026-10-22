package app.brief.system

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Typeface
import android.text.Spannable
import android.text.Spanned
import android.text.TextPaint
import android.text.style.LeadingMarginSpan
import android.text.style.LineHeightSpan
import android.text.style.MetricAffectingSpan

internal class CaptureSpan(
  private val size: Float,
  private val font: Typeface,
  private val color: Int,
  private val margin: Int,
  private val height: Int,
  private val topGap: Int = 0
) : MetricAffectingSpan(), LeadingMarginSpan, LineHeightSpan {
  fun applyTo(text: Spannable, start: Int, end: Int) {
    if (start < end) text.setSpan(this, start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
  }
  fun removeFrom(text: Spannable) { text.removeSpan(this) }
  override fun updateMeasureState(paint: TextPaint) { paint.textSize = size; paint.typeface = font }
  override fun updateDrawState(paint: TextPaint) { updateMeasureState(paint); paint.color = color }
  override fun getLeadingMargin(first: Boolean) = margin
  override fun drawLeadingMargin(canvas: Canvas, paint: Paint, x: Int, dir: Int, top: Int, baseline: Int, bottom: Int, text: CharSequence, start: Int, end: Int, first: Boolean, layout: android.text.Layout) = Unit
  override fun chooseHeight(text: CharSequence, start: Int, end: Int, spanstartv: Int, lineHeight: Int, metrics: Paint.FontMetricsInt) {
    val extra = height - (metrics.descent - metrics.ascent)
    metrics.descent += extra / 2
    metrics.ascent = metrics.descent - height
    if (start == (text as Spanned).getSpanStart(this)) metrics.ascent -= topGap
    metrics.top = metrics.ascent
    metrics.bottom = metrics.descent
  }
}
