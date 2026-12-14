import Image from "next/image";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import PageFrame from "@/components/site/PageFrame";
import { CompanyCTA, CompanyHeading, CompanyMasthead, CompanyTeam } from "@/components/company/CompanyElements";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("Press & brand", "Century company information, founder profiles and a downloadable brand wordmark. Contact Vitali for press and company enquiries.", "/press");

export default function PressPage() {
  return (
    <PageFrame showContact={false}>
      <div className="co-page co-press">
        <CompanyMasthead eyebrow="Press & brand" title={<>A clear introduction<br />to Century</>} description="Company information, people and brand materials in one place. For an interview or additional context, speak directly with Vitali" link={{ href: "#brand-materials", label: "Explore brand materials" }} />
        <section className="co-section co-press-overview">
          <div className="shell co-editorial-split">
            <CompanyHeading eyebrow="About the company" title={<>Century,<br />in a few words</>} />
            <div className="co-prose"><p className="co-lead">Century develops an innovation management system for regulated enterprises.</p><p>The platform connects three stages: specification of business requests, development of agents and workflows, and governance through quality metrics, versions, access control and audit records.</p><p>Century combines this platform with process discovery, focused pilots and training. The approach helps organizations build their own capacity to create, evaluate and maintain automations in their chosen infrastructure.</p><a className="co-text-link" href="/about-us/">More about Century<ArrowUpRight size={18} aria-hidden="true" /></a></div>
          </div>
        </section>
        <section className="co-section co-warm" id="brand-materials">
          <div className="shell">
            <div className="co-section-top"><CompanyHeading eyebrow="Brand materials" title={<>Wordmark<br />and monogram</>} /><p>The Century wordmark and monogram in light and dark versions. Download the original PNG files for profiles, presentations and company materials.</p></div>
            <div className="co-brand-grid">
              <a className="co-brand-asset" href="/brand/century-avatar-white.png" download="century-avatar-white.png"><div className="co-brand-specimen"><Image src="/brand/century-logo.svg" alt="Century dark wordmark" width={442} height={116} /></div><div className="co-brand-download"><span>Dark wordmark<small>PNG · light background</small></span><ArrowDown size={20} aria-hidden="true" /></div></a>
              <a className="co-brand-asset" href="/brand/century-avatar-black.png" download="century-avatar-black.png"><div className="co-brand-specimen co-brand-specimen-dark"><Image src="/brand/century-logo-white.svg" alt="Century white wordmark" width={442} height={116} /></div><div className="co-brand-download"><span>White wordmark<small>PNG · dark background</small></span><ArrowDown size={20} aria-hidden="true" /></div></a>
              <a className="co-brand-asset" href="/brand/century-monogram-white.png" download="century-monogram-white.png"><div className="co-brand-specimen co-brand-specimen-monogram"><Image src="/brand/century-symbol.svg" alt="Century dark monogram" width={80} height={100} /></div><div className="co-brand-download"><span>Dark monogram<small>PNG · light background</small></span><ArrowDown size={20} aria-hidden="true" /></div></a>
              <a className="co-brand-asset" href="/brand/century-monogram-black.png" download="century-monogram-black.png"><div className="co-brand-specimen co-brand-specimen-dark co-brand-specimen-monogram"><Image src="/brand/century-symbol-white.svg" alt="Century white monogram" width={80} height={100} /></div><div className="co-brand-download"><span>White monogram<small>PNG · dark background</small></span><ArrowDown size={20} aria-hidden="true" /></div></a>
            </div>
            <div className="co-brand-guidance"><p>Use the supplied proportions and colours. Keep clear space around the mark and choose a light or dark version with enough contrast.</p><span>Original brand artwork<br />PNG · 2048 × 2048 px</span></div>
            <div className="co-brand-palette" role="group" aria-labelledby="brand-palette-title">
              <div><h3 className="co-brand-palette-title" id="brand-palette-title">Brand colours</h3><p>Use graphite, grey and white for brand materials. Preserve the supplied logo colours and keep a clear contrast with the background.</p></div>
              <ul className="co-brand-swatches">
                <li><span className="co-brand-swatch co-brand-swatch-graphite" aria-hidden="true" /><span>Graphite<code>#1F2328</code></span></li>
                <li><span className="co-brand-swatch co-brand-swatch-grey" aria-hidden="true" /><span>Grey<code>#4C4F53</code></span></li>
                <li><span className="co-brand-swatch co-brand-swatch-light-grey" aria-hidden="true" /><span>Light grey<code>#F8F8F9</code></span></li>
                <li><span className="co-brand-swatch co-brand-swatch-white" aria-hidden="true" /><span>White<code>#FFFFFF</code></span></li>
              </ul>
            </div>
          </div>
        </section>
        <section className="co-section" id="founders">
          <div className="shell"><div className="co-section-top"><CompanyHeading eyebrow="Founder profiles" title={<>The people<br />behind Century</>} /><p>Meet the founders and find their public profiles. For interviews and company enquiries, contact Vitali</p></div><CompanyTeam compact /></div>
        </section>
        <CompanyCTA eyebrow="Press enquiries" title={<>Need a little<br />more context?</>} description="For questions about Century, interview requests or brand materials, message Vitali. Include the topic, publication or organisation, and any deadline so the conversation has a useful starting point" />
      </div>
    </PageFrame>
  );
}
