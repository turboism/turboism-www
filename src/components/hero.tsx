import { Button } from "@/components/ui/button";
import { siteConfig } from "@/data/site";
import { translations, Language } from "@/lib/i18n";

const codeHtml = `<div class="w-full rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden font-mono text-[13px] md:text-sm">
    <!-- Window Header -->
    <div class="flex items-center justify-between px-4 py-3 bg-slate-950/80 border-b border-slate-800 text-slate-400 backdrop-blur-sm">
        <div class="flex items-center space-x-2.5">
            <div class="w-3 h-3 rounded-full bg-red-500/80"></div>
            <div class="w-3 h-3 rounded-full bg-amber-500/80"></div>
            <div class="w-3 h-3 rounded-full bg-emerald-500/80"></div>
        </div>
        <div class="text-xs tracking-widest text-slate-500 uppercase font-sans font-semibold">PluginSnippet.java</div>
        <div class="w-12"></div>
    </div>

    <!-- Code Body -->
    <div class="p-6 md:p-8 overflow-x-auto text-slate-200 leading-[1.7]">
        <pre class="whitespace-pre-wrap break-all"><code class="language-java"><span class="text-slate-400 font-medium">@Override</span>
<span class="text-sky-400 font-semibold">public float</span> <span class="text-amber-300">beforeSetParameterValue</span>(<span class="text-purple-400">final</span> <span class="text-teal-300">Parameter</span> parameter, <span class="text-sky-400 font-semibold">float</span> value) {
    <span class="text-purple-400 font-semibold">if</span> (<span class="text-emerald-300">"ParamMouthOpen"</span>.<span class="text-amber-200">equals</span>(parameter.<span class="text-amber-200">id</span>().<span class="text-amber-200">value</span>())) {
        <span class="text-purple-400 font-semibold">return</span> value &gt; <span class="text-orange-400">1f</span> ? <span class="text-orange-400">1f</span> : Math.<span class="text-amber-200">max</span>(<span class="text-orange-400">0f</span>, value);
    }
    <span class="text-purple-400 font-semibold">return</span> value;
}

<span class="text-sky-400 font-semibold">public void</span> <span class="text-amber-300">demo</span>(<span class="text-teal-300">PluginContext</span> context) {
    <span class="text-sky-400 font-semibold">var</span> model = context.<span class="text-amber-200">cubism</span>().<span class="text-amber-200">activeModel</span>().<span class="text-amber-200">orElseThrow</span>();
    <span class="text-sky-400 font-semibold">var</span> mouth = model.<span class="text-amber-200">parameters</span>().<span class="text-amber-200">findById</span>(<span class="text-emerald-300">"ParamMouthOpen"</span>).<span class="text-amber-200">orElseThrow</span>();
    <span class="text-sky-400 font-semibold">float</span> next = mouth.<span class="text-amber-200">getValue</span>() &gt; <span class="text-orange-400">0.5f</span> ? <span class="text-orange-400">0f</span> : <span class="text-orange-400">1f</span>;
    mouth.<span class="text-amber-200">setValue</span>(next);
    model.<span class="text-amber-200">update</span>();
    context.<span class="text-amber-200">logger</span>().<span class="text-amber-200">info</span>(<span class="text-emerald-300">"Turboism value -&gt; "</span> + next);
}</code></pre>
    </div>
</div>`;

export function Hero({ lang }: { lang: Language }) {
  const t = translations[lang].hero;

  return (
    <section className="container mx-auto flex flex-col justify-center px-4 md:px-8 mt-12 md:mt-20">
      <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-2">
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left z-10">
          <h1 className="max-w-4xl text-5xl font-extrabold tracking-tight text-slate-900 sm:text-6xl md:text-7xl leading-[1.1]">
            {t.title1}<br/>
            <span className="text-orange-500">
              {t.title2}
            </span>
          </h1>

          <div className="mt-10 max-w-xl text-slate-500 relative">
            <p className="text-xl md:text-2xl font-light italic leading-relaxed text-slate-600/90">
              &ldquo;{t.description}&rdquo;
            </p>
            <p className="mt-4 text-sm font-medium tracking-wide text-slate-400">
              {t.author}
            </p>
          </div>

          <div className="mt-14 flex flex-wrap items-center justify-center lg:justify-start gap-4">
            <Button
              size="lg"
              className="bg-blue-600 text-white rounded-full px-8 py-7 text-lg hover:bg-blue-700 shadow-lg shadow-blue-500/20 transition-all hover:-translate-y-1 hover:shadow-blue-500/30 font-medium"
              render={<a
                href={`${siteConfig.links.github}/Turboism/releases`}
                target="_blank"
                rel="noopener noreferrer"
              />}
            >
              {t.download}
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="rounded-full px-8 py-7 text-lg border-slate-200 bg-white/50 backdrop-blur-sm text-slate-700 hover:border-slate-300 hover:bg-white transition-all hover:-translate-y-1 font-medium shadow-sm"
              render={<a href={siteConfig.links.docs} />}
            >
              {t.docs}
            </Button>
          </div>
        </div>

        <div className="w-full lg:pl-10 z-10 float-element">
          <div dangerouslySetInnerHTML={{ __html: codeHtml }} />
        </div>
      </div>
    </section>
  );
}
