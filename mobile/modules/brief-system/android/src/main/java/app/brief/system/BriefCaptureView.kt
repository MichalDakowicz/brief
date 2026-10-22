package app.brief.system

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Typeface
import android.text.Editable
import android.text.InputType
import android.text.NoCopySpan
import android.text.TextWatcher
import android.os.Build
import android.view.Gravity
import android.view.accessibility.AccessibilityNodeInfo
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import com.facebook.react.common.assets.ReactFontManager
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import kotlin.math.ceil
import kotlin.math.max

class BriefCaptureView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override val shouldUseAndroidLayout = true
  private val onEdit by EventDispatcher<Map<String, Any>>()
  private val onSelection by EventDispatcher<Map<String, Int>>()
  private var applying = false
  private var revision = 0
  private var raw = false
  private var textScale = 1f
  private var reportedHeight = 0
  private val endGuard = NoCopySpan.Concrete()
  private val density = resources.displayMetrics.density
  private val textDensity get() = resources.displayMetrics.scaledDensity * textScale
  private val editor = object : EditText(context) {
    override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
      super.onInitializeAccessibilityNodeInfo(info)
      info.text = draftText()
    }

    override fun onSelectionChanged(start: Int, end: Int) {
      super.onSelectionChanged(start, end)
      if (applying || start < 0 || end < 0) return
      val limit = text?.let { it.getSpanStart(endGuard).takeIf { offset -> offset >= 0 } ?: it.length } ?: 0
      if (start > limit || end > limit) { setSelection(start.coerceAtMost(limit), end.coerceAtMost(limit)); return }
      onSelection(mapOf("start" to start, "end" to end))
    }

    override fun onDraw(canvas: Canvas) {
      drawGutter(canvas)
      super.onDraw(canvas)
    }

    override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
      super.onLayout(changed, left, top, right, bottom)
      reportHeight()
    }
  }

  init {
    orientation = VERTICAL
    editor.background = null
    editor.setPadding(0, 0, 0, 0)
    editor.gravity = Gravity.TOP or Gravity.START
    editor.includeFontPadding = false
    editor.inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
    editor.setTextColor(Color.rgb(241, 242, 243))
    editor.setHintTextColor(Color.TRANSPARENT)
    editor.hint = "what just hit you?"
    editor.contentDescription = "what just hit you?"
    editor.highlightColor = Color.argb(100, 163, 230, 53)
    if (Build.VERSION.SDK_INT >= 29) editor.textCursorDrawable?.setTint(Color.rgb(163, 230, 53))
    editor.setHorizontallyScrolling(false)
    editor.isVerticalScrollBarEnabled = false
    addView(editor, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT))
    editor.addTextChangedListener(object : TextWatcher {
      override fun beforeTextChanged(text: CharSequence?, start: Int, count: Int, after: Int) = Unit
      override fun onTextChanged(text: CharSequence?, start: Int, before: Int, count: Int) = Unit
      override fun afterTextChanged(text: Editable) {
        if (applying) return
        val value = draftText()
        revision++
        formatText()
        onEdit(mapOf("text" to value, "revision" to revision))
      }
    })
    formatText()
  }

  fun setDocument(document: Map<String, Any?>) {
    val text = document["text"] as? String ?: return
    val acknowledged = (document["revision"] as? Number)?.toInt() ?: 0
    // Never replace newer IME edits with an older React echo.
    if (acknowledged != revision || text == draftText()) return
    val start = editor.selectionStart.coerceIn(0, text.length)
    val end = editor.selectionEnd.coerceIn(0, text.length)
    applying = true
    editor.setText(text)
    editor.setSelection(start, end)
    applying = false
    formatText()
  }

  fun setRaw(value: Boolean) { if (raw != value) { raw = value; formatText() } }
  fun setTextScale(value: Float) { if (textScale != value) { textScale = value; formatText() } }
  fun setEditable(value: Boolean) { editor.isEnabled = value }
  fun focusEditor() {
    editor.requestFocus()
    (context.getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager).showSoftInput(editor, InputMethodManager.SHOW_IMPLICIT)
  }

  private fun formatText() {
    val text = editor.text ?: return
    applying = true
    val value = draftText()
    val selectionStart = editor.selectionStart.coerceIn(0, value.length)
    val selectionEnd = editor.selectionEnd.coerceIn(0, value.length)
    text.getSpans(0, text.length, CaptureSpan::class.java).forEach { it.removeFrom(text) }
    val guardStart = text.getSpanStart(endGuard)
    if (guardStart >= 0) { text.removeSpan(endGuard); text.delete(guardStart, guardStart + 1) }
    // Android ignores paragraph spans on a final empty line. Give that display
    // paragraph one invisible glyph; keep it outside the draft and selection.
    if (value.endsWith('\n')) {
      text.append('\u200B')
      text.setSpan(endGuard, value.length, text.length, android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
    }
    val family = ReactFontManager.getInstance()
    val hasNotes = !raw && text.contains('\n')
    editor.typeface = family.getTypeface(if (hasNotes) "Geist_400Regular" else "Geist_500Medium", Typeface.NORMAL, context.assets)
    editor.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, (if (raw) 20 else if (hasNotes) 17 else 24) * textDensity)
    editor.setLineSpacing(0f, 1f)
    var start = 0
    val lines = text.toString().split('\n')
    lines.forEachIndexed { index, line ->
      val end = start + line.length + if (index < lines.lastIndex) 1 else 0
      val note = !raw && index > 0
      val span = CaptureSpan(
        (if (note) 17 else if (raw) 20 else 24) * textDensity,
        family.getTypeface(if (note) "Geist_400Regular" else "Geist_500Medium", Typeface.NORMAL, context.assets),
        if (note) Color.rgb(200, 203, 208) else Color.rgb(241, 242, 243),
        ((if (note) 24 else if (raw) 22 else 0) * density * textScale).toInt(),
        ((if (raw) 27 else if (note) 30 else 31) * textDensity).toInt(),
        if (note && index == 1) (6 * textDensity).toInt() else 0
      )
      span.applyTo(text, start, end)
      start = end
    }
    editor.minHeight = (90 * density).toInt()
    if (editor.selectionStart != selectionStart || editor.selectionEnd != selectionEnd) editor.setSelection(selectionStart, selectionEnd)
    applying = false
    editor.requestLayout()
    editor.invalidate()
    post { reportHeight() }
  }

  private fun reportHeight() {
    val layout = editor.layout ?: return
    val text = draftText()
    val lastLine = layout.lineCount - 1
    val separator = text.indexOf('\n')
    val lastRowHeight = if (raw) 27 else if (separator < 0) 31 else 30
    val firstNoteGap = if (!raw && separator >= 0 && layout.getLineStart(lastLine) == separator + 1) 6 else 0
    // StaticLayout measures a trailing empty paragraph with the base font.
    // Reserve its real row height before typing so the first glyph cannot resize it.
    val contentHeight = layout.getLineTop(lastLine) + ((lastRowHeight + firstNoteGap) * textDensity).toInt()
    val height = max((90 * density).toInt(), contentHeight)
    if (editor.layoutParams.height != height) {
      editor.layoutParams = editor.layoutParams.apply { this.height = height }
    }
    if (reportedHeight == height) return
    reportedHeight = height
    shadowNodeProxy.setStyleSize(null, ceil(height / density.toDouble()))
  }

  private fun drawGutter(canvas: Canvas) {
    val layout = editor.layout ?: return
    val text = draftText()
    if (text.isEmpty()) {
      val hint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.rgb(110, 115, 123)
        textSize = 26 * textDensity
        typeface = ReactFontManager.getInstance().getTypeface("Geist_600SemiBold", Typeface.NORMAL, context.assets)
      }
      canvas.drawText("what just hit you?", 0f, layout.getLineBaseline(0).toFloat(), hint)
      return
    }
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(51, 55, 62); strokeWidth = 2 * density * textScale; style = Paint.Style.STROKE }
    val step = density * textScale
    val centers = mutableListOf<Float>()
    var start = 0
    text.split('\n').forEachIndexed { index, line ->
      val row = layout.getLineForOffset(start)
      val center = layout.getLineBaseline(row) - 6 * step
      if (raw) {
        paint.style = Paint.Style.FILL
        canvas.drawCircle(5 * step, center, 2 * step, paint)
      } else if (index > 0) centers.add(center)
      start += line.length + 1
    }
    if (centers.isEmpty()) return
    val x = 8 * step; val end = 18 * step; val radius = 6 * step; val last = centers.last()
    val path = Path().apply {
      moveTo(x, centers.first() - 23 * step)
      lineTo(x, last - radius)
      quadTo(x, last, x + radius, last)
      lineTo(end, last)
      centers.dropLast(1).forEach { y -> moveTo(x, y); lineTo(end, y) }
    }
    canvas.drawPath(path, paint)
  }

  private fun draftText(): String {
    val text = editor.text ?: return ""
    val guardStart = text.getSpanStart(endGuard)
    return if (guardStart < 0) text.toString() else text.toString().removeRange(guardStart, guardStart + 1)
  }
}
