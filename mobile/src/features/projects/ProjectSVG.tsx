import { useEffect, useMemo, useState } from 'react';
import { SvgXml } from 'react-native-svg';
import { normalizeProjectSVG } from '../../lib/projectSVG';
import { usePictureURL } from '../briefs/useMedia';
import { colors } from '../../design/tokens';
import { ProjectIcon } from '../../ui/ProjectIcon';

export function ProjectSVG({ path, size, monochrome = true, color = colors.ground }: { path: string; size: number; monochrome?: boolean; color?: string }) {
  const url = usePictureURL(path);
  const [source, setSource] = useState<{ url: string; xml: string }>();
  useEffect(() => {
    if (!url) return;
    let active = true;
    void fetch(url).then(async response => {
      if (!response.ok) throw new Error('could not load project SVG');
      const xml = await response.text();
      const safe = normalizeProjectSVG(xml, false).slice(4);
      if (active) setSource({ url, xml: safe });
    }).catch(() => {});
    return () => { active = false; };
  }, [url]);
  const xml = useMemo(() => source && source.url === url ? normalizeProjectSVG(source.xml, monochrome).slice(4) : undefined, [source, url, monochrome]);
  return xml ? <SvgXml xml={xml} width={size} height={size} color={color} /> : <ProjectIcon name="term" size={size} color={color} />;
}
