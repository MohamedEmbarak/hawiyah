import type { Fixture } from './support';

export default {
  vanilla: `<div class="hw-app-shell" data-side="end"><a class="hw-skip-link" data-hw="skip-link" href="#main">Skip to the content</a><div class="hw-app-shell-header">Portal</div><aside class="hw-app-shell-sidebar">Links</aside>
    <main class="hw-app-shell-main" id="main" tabindex="-1">Content</main><div class="hw-app-shell-footer">Help</div></div>`,
  react: ({ AppShell }, h) => [h(AppShell, { skipLabel: 'Skip to the content', header: 'Portal', sidebar: 'Links', footer: 'Help', ...{ 'data-side': 'end' } }, 'Content')],
  vue: ({ AppShell }, h) => [h(AppShell, { skipLabel: 'Skip to the content', side: 'end' }, { header: () => 'Portal', sidebar: () => 'Links', footer: () => 'Help', default: () => 'Content' })],
  angular: '<hw-app-shell skipLabel="Skip to the content" side="end"><span hwShellHeader>Portal</span><span hwShellSidebar>Links</span>Content<span hwShellFooter>Help</span></hw-app-shell>',
} satisfies Fixture;
