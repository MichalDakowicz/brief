export async function previewFixture(userId: string) {
  if (userId === 'design-preview-chat') return (await import('./chatFixture')).chatFixture();
  const fixtures = await import('./fixture');
  return userId === 'design-preview-inbox'
    ? fixtures.inboxFixture()
    : userId === 'design-preview-inbox-empty'
      ? fixtures.inboxEmptyFixture()
      : userId === 'design-preview-brief'
        ? fixtures.briefFixture()
        : fixtures.designFixture();
}
