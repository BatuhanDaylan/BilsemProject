// Node 24 TS dosyalarını tipleri silerek çalıştırır ama uzantısız göreli içe aktarmayı ('./types') çözemez.
// Bu kanca, src/core'daki üreteçleri betikten çağırabilmek için eksik '.ts' uzantısını ekler.
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, next) {
    if (/^\.{1,2}\//.test(specifier) && !/\.[cm]?[jt]sx?$|\.json$/.test(specifier)) {
      for (const ext of ['.ts', '/index.ts']) {
        try {
          return next(specifier + ext, context);
        } catch {
          // sıradaki uzantıyı dene
        }
      }
    }
    return next(specifier, context);
  },
});
