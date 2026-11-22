export async function previewFixture(userId: string) {
  if (userId === 'design-preview-visual-parity' || userId === 'design-preview-visual-parity-empty') {
    const { parityImage, visualParityData } = await import('../../../scripts/fixtures/visualParityData');
    const data = visualParityData(userId.endsWith('-empty'));
    const { putRecord } = await import('./persistence');
    for (const file of data.attachments) {
      const bytes = Uint8Array.from(atob(parityImage), char => char.charCodeAt(0));
      await putRecord('brief-web:' + userId + ':file:' + file.id, new Blob([bytes], { type: file.mime_type }));
    }
    return data;
  }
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
