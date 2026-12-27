import React from 'react';
import { nationalData } from '../lib/metrics';
import { fmtInt } from '../lib/format';

export const AboutDataSection: React.FC = () => {
  return (
    <section id="about-data" className="about-section" aria-labelledby="about-data-heading">
      <div className="section-intro">
        <span className="section-number">03</span>
        <div>
          <h2 id="about-data-heading" className="section-heading">
            About the data &amp; methodological limits
          </h2>
          <p className="section-lead">
            Every figure on this page comes strictly from Comparative Statements 1–14 of{' '}
            <em>Health Dynamics of India (Infrastructure and Human Resources) 2024–25</em>,
            published by the Ministry of Health &amp; Family Welfare (MoHFW), Government of India
            (data as on March 2005, March 2024, and March 2025).
          </p>
        </div>
      </div>

      <div className="about-grid">
        <div className="about-col">
          <h3 className="about-subheading">Definitions &amp; symbols</h3>
          <dl className="def-list">
            <dt>Required (req)</dt>
            <dd>
              Posts needed under Indian Public Health Standards norms: 1 Doctor per PHC; 1
              Radiographer per CHC; 1 Pharmacist per PHC + CHC; Lab technicians (1 per PHC + 1 per
              CHC in 2005, rising to 2 per CHC in 2025); Nursing staff (1 per PHC + 7 per CHC in
              2005, rising to 2 per PHC + 10 per CHC in 2025). Specialists at CHCs have no
              published required column in Table 6.
            </dd>
            <dt>Sanctioned (san) &amp; In position (pos)</dt>
            <dd>
              Posts officially approved by the state/UT versus staff actually serving in rural
              facilities.
            </dd>
            <dt>Posts filled (% = pos / san)</dt>
            <dd>
              Share of sanctioned posts filled. Values above 100% occur when in-position staff exceed
              sanctioned posts; map colour and chair icons cap at 100 while displaying the true
              percentage. When sanctioned is 0 or missing, no rate is computed.
            </dd>
            <dt>Vacant (vac) &amp; Shortfall (short)</dt>
            <dd>
              Vacant = sanctioned minus in position; Shortfall = required minus in position.
              Surplus (<code>*</code>) means 0 gap.
            </dd>
            <dt>NA / NAPP / —</dt>
            <dd>
              <code>NA</code>: not available; <code>NAPP</code>: not applicable (0 facilities
              functioning); <code>—</code>: state/UT did not exist separately in 2005.
            </dd>
          </dl>
        </div>

        <div className="about-col">
          <h3 className="about-subheading">Seven essential caveats</h3>
          <ol className="caveat-list">
            <li>
              <strong>Missing 2005 data (like-for-like counts differ by measure):</strong> Assam,
              Bihar, Jharkhand and Uttar Pradesh lack most 2005 staffing figures; other states lack
              specific 2005 rows (e.g., Arunachal, J&amp;K and Nagaland for Sub Centre buildings;
              Himachal and Odisha for specialists; MP and Mizoram for radiographers). National
              2005→2025 comparisons cover <strong>28 units</strong> for doctors, pharmacists, lab
              techs and nurses; <strong>25 units</strong> for specialists and radiographers;{' '}
              <strong>27 units</strong> for Sub Centre and PHC buildings; and{' '}
              <strong>26 units</strong> for CHC buildings.
            </li>
            <li>
              <strong>Required norms changed between 2005 and 2025:</strong> Lab technicians rose
              from 1 to 2 per CHC; nursing staff rose from 1 per PHC + 7 per CHC to 2 per PHC + 10
              per CHC. Therefore, shortfall against required norms is shown for{' '}
              <strong>2025 only</strong> and is never compared across years.
            </li>
            <li>
              <strong>Boundary changes:</strong> Telangana was formed from Andhra Pradesh (2014);
              Jammu &amp; Kashmir and Ladakh were bifurcated into two UTs (Aug 2019); Dadra &amp;
              Nagar Haveli and Daman &amp; Diu merged (Jan 2020; already summed in Appendix A). In
              2005 and Change views, Telangana is combined into Andhra Pradesh and Ladakh into J&amp;K;
              the 2025 view shows them separately.
            </li>
            <li>
              <strong>Published vacancy &amp; shortfall totals ignore surplus:</strong> MoHFW All-India
              totals sum only positive state vacancies/shortfalls and ignore state surpluses. By
              contrast, national “posts filled” (<code>pos / san</code>) nets surplus against
              vacancy. For example, All-India 2025 PHC doctors total{' '}
              {fmtInt(nationalData.staff.doctors.allIndia2025.san)} sanctioned and{' '}
              {fmtInt(nationalData.staff.doctors.allIndia2025.pos)} in position (net difference{' '}
              {fmtInt(nationalData.staff.doctors.allIndia2025.vacNet)}), whereas the published
              state-summed vacancy ignoring surplus is{' '}
              {fmtInt(nationalData.staff.doctors.allIndia2025.vacIgnoringSurplus)}.
            </li>
            <li>
              <strong>Source quirk:</strong> Meghalaya&apos;s 2025 pharmacist shortfall is printed as{' '}
              <code>-24</code> in Table 8 (167 in position vs 143 required). It is treated here as
              surplus (0 gap), giving a sum of 5,762 across gap states (vs 5,738 printed).
            </li>
            <li>
              <strong>Sharp changes worth verifying (cause not given in source):</strong> Between
              2024 and 2025, Uttar Pradesh&apos;s PHC doctors moved 2,827 → 1,682 and CHC specialists
              976 → 1,519; Madhya Pradesh&apos;s pharmacists 2,015 → 1,193; West Bengal&apos;s lab
              technicians 1,619 → 1,139; and Dadra &amp; Nagar Haveli and Daman &amp; Diu went from
              3 CHCs → 0. Between 2005 and 2025, Himachal Pradesh&apos;s nursing staff moved 1,259 →
              214, Kerala&apos;s sanctioned specialists 424 → 38, and Tamil Nadu&apos;s CHCs 35 →
              388. Figures are shown as published and flagged with <code>!</code> without guessing
              causes.
            </li>
            <li>
              <strong>Scope &amp; interpretation:</strong> Rural government facilities only—no beds,
              population-to-facility ratios, or private-sector capacity are included. Only 2005 and
              2025 endpoints (plus 2024 where published) are shown; no intermediate trend is
              implied. A filled post counts headcount on paper and says nothing about attendance,
              training, or quality of care.
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
};
