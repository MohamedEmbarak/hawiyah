// Compile steps shared by the build (Node, for the precompiled examples) and the
// editor worker (browser, for edited code). Each function takes the compiler it
// needs as an argument, so the same code runs with the Node packages at build
// time and with the files of runtime/compilers/ in the browser.

/** Stylesheet imports are dropped: the preview already loads @hawiyah/styles. */
export function stripCssImports(code) {
  return code.replace(/^[ \t]*import\s+['"][^'"]+\.css['"][ \t]*;?[ \t]*$/gm, '');
}

/** A compile error at a position of the edited file. */
export class CompileError extends Error {
  constructor(message, line = 0, column = 0) {
    super(message);
    this.line = line;
    this.column = column;
  }
}

function sucraseError(error) {
  const raw = error instanceof Error ? error.message : String(error);
  const loc = error && error.loc;
  const message = raw.replace(/^Error transforming [^:]*: /, '').replace(/\s*\(\d+:\d+\)$/, '');
  return new CompileError(message, loc ? loc.line : 0, loc ? loc.column + 1 : 0);
}

/** App.tsx, or App.jsx when typescript is false, to an ES module (automatic JSX runtime). */
export function compileReact(sucrase, source, typescript = true) {
  try {
    return sucrase.transform(stripCssImports(source), {
      transforms: typescript ? ['typescript', 'jsx'] : ['jsx'],
      jsxRuntime: 'automatic',
      production: true,
      filePath: typescript ? 'App.tsx' : 'App.jsx',
      disableESTransforms: true,
    }).code;
  } catch (error) {
    throw sucraseError(error);
  }
}

/** App.vue to an ES module; styles are returned as text and injected by the preview. */
export function compileVue(sfc, sucrase, source) {
  const id = 'app';
  const { descriptor, errors } = sfc.parse(source, { filename: 'App.vue' });
  if (errors.length > 0) {
    const first = errors[0];
    throw new CompileError(first.message ?? String(first), first.loc?.start.line ?? 0, (first.loc?.start.column ?? 0) + 1);
  }
  const scoped = descriptor.styles.some((style) => style.scoped);
  const scopeId = `data-v-${id}`;
  let script;
  let lang = descriptor.scriptSetup?.lang ?? descriptor.script?.lang;
  try {
    if (descriptor.script || descriptor.scriptSetup) {
      script = sfc.compileScript(descriptor, {
        id,
        inlineTemplate: true,
        templateOptions: { compilerOptions: { scopeId: scoped ? scopeId : undefined } },
      }).content;
    } else if (descriptor.template) {
      const template = sfc.compileTemplate({
        source: descriptor.template.content,
        filename: 'App.vue',
        id,
        scoped,
        compilerOptions: { scopeId: scoped ? scopeId : undefined },
      });
      if (template.errors.length > 0) throw new CompileError(String(template.errors[0]));
      script = `${template.code}\nexport default { render };\n`;
      lang = undefined;
    } else {
      throw new CompileError('App.vue has no <template> and no <script>.');
    }
  } catch (error) {
    if (error instanceof CompileError) throw error;
    const loc = error && error.loc;
    throw new CompileError(error instanceof Error ? error.message : String(error), loc?.start?.line ?? 0, (loc?.start?.column ?? 0) + 1);
  }
  if (lang === 'ts' || lang === 'tsx') {
    try {
      script = sucrase.transform(script, {
        transforms: lang === 'tsx' ? ['typescript', 'jsx'] : ['typescript'],
        disableESTransforms: true,
        filePath: 'App.vue.ts',
      }).code;
    } catch (error) {
      throw sucraseError(error);
    }
  }
  script = stripCssImports(script);
  if (scoped) {
    script = script.replace(/export default\s*/, 'const __sfc__ = ');
    script += `\n__sfc__.__scopeId = ${JSON.stringify(scopeId)};\nexport default __sfc__;\n`;
  }
  const css = descriptor.styles
    .map((style) => sfc.compileStyle({ source: style.content, filename: 'App.vue', id: scopeId, scoped: style.scoped }).code)
    .join('\n');
  return { code: script, css };
}

/** app.component.ts to an ES module with legacy decorators (Angular JIT). */
export function compileAngular(ts, source) {
  const result = ts.transpileModule(stripCssImports(source), {
    fileName: 'app.component.ts',
    reportDiagnostics: true,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      experimentalDecorators: true,
      emitDecoratorMetadata: false,
      useDefineForClassFields: false,
      importHelpers: false,
      sourceMap: false,
    },
  });
  const diagnostic = (result.diagnostics ?? [])[0];
  if (diagnostic) {
    const text = typeof diagnostic.messageText === 'string' ? diagnostic.messageText : diagnostic.messageText.messageText;
    const position = diagnostic.file && diagnostic.start !== undefined ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start) : null;
    throw new CompileError(text, position ? position.line + 1 : 0, position ? position.character + 1 : 0);
  }
  return result.outputText;
}
