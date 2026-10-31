package app.brief.system

/** Only the visible entry animation may consume hardware keyboard input. */
object BriefLaunchInput {
  @Volatile var active = false
}
