import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Project } from '@brief/core';
import { projectAgentPrompt, safeExternal } from '@brief/core';
import { useUI } from '../../ui/UI';
import { useNavigation } from '../../navigation/Navigation';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
import { Artwork } from './ProjectArtwork';
import { useProjectArtwork } from './projectArtStorage';
import { ProjectGlyph } from './ProjectGlyph';
import { ProjectEditor } from './ProjectEditor';
import { useExport } from '../briefs/useExport';
export function ProjectHeader({
  project,
  figures,
  toggle,
  board = false,
  children,
}: {
  project: Project;
  figures: boolean;
  toggle: () => void;
  board?: boolean;
  children?: ReactNode;
}) {
  const marker = useRef<HTMLDivElement>(null),
    [compact, setCompact] = useState(false);
  useEffect(() => {
    const node = marker.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setCompact(!entry.isIntersecting), {
      root: node.closest('.pane-content'),
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const ui = useUI(),
    nav = useNavigation(),
    art = useProjectArtwork(project),
    repo = safeExternal(project.repo_url ?? '');
  const exportFiles = useExport();
  const copy = async () => {
    await navigator.clipboard.writeText(projectAgentPrompt(project));
    ui.toast('prompt copied · paste it into an agent with Brief MCP');
  };
  return (
    <>
      <div ref={marker} className="project-heading-marker" aria-hidden="true" />
      <header className={'project-source-heading' + (board ? ' board-heading' : compact ? ' compact-heading' : '')}>
        <span className="project-head-icon" style={{ background: project.color }}>
          {art ? <Artwork art={art} monochrome={project.art_monochrome !== false} /> : <ProjectGlyph name={project.icon} size={28} />}
        </span>
        <div className="project-name-stack">
          <h1>{project.name}</h1>
          <div className="project-repo-line">
            {project.repo_url &&
              (repo ? (
                <a href={repo} target="_blank" rel="noreferrer">
                  {project.repo_url.replace('https://github.com/', '')}
                </a>
              ) : (
                <span>{project.repo_url}</span>
              ))}
            {project.repo_url && project.repo_path ? ' · ' : ''}
            {project.repo_path}
          </div>
        </div>
        {children}
        <div className="project-head-actions">
          <button aria-label={figures ? 'hide figures' : 'show figures'} aria-pressed={figures} onClick={toggle}>
            <PrototypeIcon name="fig" />
          </button>
          <button aria-label="copy a prompt" onClick={() => void copy().catch(ui.report)}>
            <PrototypeIcon name="copyi" />
          </button>
          <button
            aria-label="project options"
            onClick={() =>
              ui.menu(project.name, [
                {
                  label: 'edit project…',
                  action: () => ui.dialog({ title: project.name, body: <ProjectEditor project={project} /> }),
                },
                { label: 'search this project', action: () => nav.open('/search?project=' + project.id, 'search') },
                { label: 'copy a prompt', action: copy },
                { label: 'export…', action: () => exportFiles({ type: 'project', id: project.id }) },
              ])
            }
          >
            <PrototypeIcon name="more" />
          </button>
        </div>
      </header>
    </>
  );
}
