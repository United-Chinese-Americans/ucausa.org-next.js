"use client";

import ReadMoreCard from "./ReadMoreCard";
import styles from "./NationalRally.module.css";

/** Press release header: shown on the page above the "Read more" button. */
function Header() {
  return (
    <>
      <p className={styles.prRelease}>FOR IMMEDIATE RELEASE</p>
      <p className={styles.prMeta}>December 10, 2026</p>
      <p className={styles.prMeta}>
        <strong>MEDIA CONTACT:</strong> Ray Liang | <a href="tel:+13043629935">(304) 362-9935</a> |{" "}
        <a href="mailto:info@ucausa.org">info@ucausa.org</a>
      </p>
      <h2 className={styles.prTitle}>NATIONAL JACKY LIANG DAY</h2>
      <p className={styles.prSubtitle}>
        A Nationwide Day of Remembrance and Action: Communities to Rally on December 12 in Honor of Jacky Jiecai
        Liang and Demand Safety and Dignity for All
      </p>
    </>
  );
}

/** The rest of the release, shown only in the popup. */
function Body() {
  return (
    <>
      <p>
        <strong>WASHINGTON, D.C.</strong> — On Saturday, December 12, 2026, community leaders, families, interfaith
        allies, and everyday residents across the United States—joined by solidarity gatherings in Canada and
        Europe—will come together for National Jacky Liang Day, a day of remembrance and action to honor the life of
        Jacky Liang (梁杰财) and call for urgent reforms to protect public safety and working families.
      </p>
      <p>
        Jacky Liang, a 42-year-old hardworking chef, devoted husband, and father, was brutally attacked and later died
        on the New York City subway while commuting home from work on the eve of Thanksgiving. His senseless death has
        sparked widespread grief and outrage, shining a spotlight on the daily vulnerabilities faced by essential
        workers and everyday Americans across the nation.
      </p>
      <p>
        Initiated and organized by United Chinese Americans (UCA) in partnership with UCA local chapters and community
        allies, the December 12 gatherings will blend solemn tribute with a unified call for accountability, public
        safety, and community solidarity.
      </p>
      <p>
        “Jacky Liang represents the backbone of our communities—an immigrant worker who labored tirelessly to provide
        for his family, asking for nothing more than to return home safely at the end of his shift,” said Haipei Shue,
        President of United Chinese Americans. “When a working father loses his life on a routine commute, it is not
        just a tragedy for one family; it is a wake-up call for our entire society. On December 12, we stand together
        across racial and cultural lines to say: enough is enough. Something must change.”
      </p>
      <p>
        Our core demands are justice for Jacky Liang, safety and dignity for all, and solidarity across our
        communities.
      </p>
      <h3>Event Highlights:</h3>
      <ul>
        <li>
          <strong>Memorial Tribute &amp; Moment of Silence:</strong> A solemn 42-second moment of silence and symbolic
          tribute honoring Liang’s 42 years of life and his dedication as a working chef.
        </li>
        <li>
          <strong>Community and People’s Voices:</strong> Invited guest speakers and testimonies from rally
          participants sharing their lived experiences and calls for safer public spaces and systemic change.
        </li>
        <li>
          <strong>Songs of Solidarity:</strong> A collective sing-along of civil rights and community anthems,
          including “We Shall Overcome” and “This Land Is Your Land,” symbolizing shared grief, resilience, and hope.
        </li>
        <li>
          <strong>Call to Civic Action:</strong> Local organizers will share position statements, civic engagement
          initiatives, and calls to action aimed at improving public safety and addressing the root causes of juvenile
          violent crime. UCA will also soon launch a multi-city dialogue across the communities to pursue shared goals
          and collaborative solutions.
        </li>
      </ul>
      <h3>EVENT DETAILS:</h3>
      <ul>
        <li>
          <strong>Locations &amp; Schedule:</strong> Visit{" "}
          <a href="https://ucausa.org/national-rally">https://ucausa.org/national-rally</a> for a full list of
          participating cities and local rally times.
        </li>
        <li>
          <strong>Media Availability:</strong> On-site interviews with event organizers and community representatives
          will be available to credentialed media.
        </li>
      </ul>
      <h3>About United Chinese Americans (UCA):</h3>
      <p>
        UCA is a nationwide nonpartisan, nonprofit coalition dedicated to enriching and empowering Chinese American
        through civic participation, political engagement, heritage sharing and youth leadership development. At UCA,
        everything is about community building.
      </p>
    </>
  );
}

export default function PressRelease() {
  return <ReadMoreCard header={<Header />} body={<Body />} label="Press release: National Jacky Liang Day" />;
}
