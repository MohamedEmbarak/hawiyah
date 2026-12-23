import ts from 'typescript';
import { expect, it } from 'vitest';

// The names of a size in the four packages. The compiler reads the types, because an application meets them there first.
const row = ['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'];
// The Platforms Code names the sizes of an avatar by their pixels.
const own: Record<string, string[]> = { avatar: ['40', '64', '80', '120'] };
// These two get md with the rest of their sizes; the list goes with them.
const later = /^(?:Hw)?(?:Progress|Spinner)(?:Props|Component)?$/;
const entries = { react: 'packages/react/src/index.ts', vue: 'packages/vue/src/index.ts', angular: 'packages/angular/src/public-api.ts', vanilla: 'packages/vanilla/src/index.ts' };

it('[SIZE-01] every size of an exported component or type has md, and every name of a size comes from one row', () => {
  const program = ts.createProgram(Object.values(entries), { strict: true, noEmit: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], skipLibCheck: true, experimentalDecorators: true, types: [] });
  const checker = program.getTypeChecker(), wrong: string[] = [], seen: string[] = [];
  for (const [adapter, file] of Object.entries(entries)) {
    const source = program.getSourceFile(file)!, typeOf = (symbol: ts.Symbol) => checker.getTypeOfSymbolAtLocation(symbol, source);
    for (const symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(source)!)) {
      const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol, types: ts.Type[] = [];
      if (target.flags & (ts.SymbolFlags.Interface | ts.SymbolFlags.TypeAlias | ts.SymbolFlags.Class)) types.push(checker.getDeclaredTypeOfSymbol(target));
      // The props of a React component are its first parameter, those of a Vue component are the $props of its instance.
      if (target.flags & (ts.SymbolFlags.Function | ts.SymbolFlags.Variable)) {
        const value = typeOf(target);
        types.push(...value.getCallSignatures().flatMap(call => call.getParameters().slice(0, 1)).map(typeOf));
        types.push(...value.getConstructSignatures().flatMap(call => call.getReturnType().getProperty('$props') ?? []).map(typeOf));
      }
      for (const type of types.flatMap(type => type.isUnion() ? type.types : [type])) {
        const size = checker.getPropertyOfType(type, 'size'); if (!size) continue;
        const members = [typeOf(size)].flatMap(found => found.isUnion() ? found.types : [found]), names = members.flatMap(member => member.isStringLiteral() ? [member.value] : []);
        const name = `${adapter} ${symbol.name}`, label = `${name}: ${checker.typeToString(typeOf(size))}`;
        if (!names.length) {
          // The native attribute of an input is a number, and the size of an uploaded file is a text; neither is a size of ours.
          if (members.some(member => member.flags & ts.TypeFlags.String && !(member.flags & ts.TypeFlags.StringLiteral)) && !members.some(member => member.flags & ts.TypeFlags.Number) && !/FileUploadItem$/.test(symbol.name)) wrong.push(label);
          continue;
        }
        seen.push(name);
        const allowed = [...row, ...Object.entries(own).flatMap(([component, more]) => new RegExp(`^(?:Hw)?${component}`, 'i').test(symbol.name) ? more : [])];
        if ((!names.includes('md') && !later.test(symbol.name)) || names.some(size => !allowed.includes(size))) wrong.push(label);
      }
    }
  }
  expect([...new Set(wrong)]).toEqual([]);
  expect(seen).toEqual(expect.arrayContaining(['react Chip', 'react ChipProps', 'vue Chip', 'angular HwChipComponent', 'react AvatarProps', 'vue TextField', 'angular HwIconButtonComponent']));
}, 240_000);
