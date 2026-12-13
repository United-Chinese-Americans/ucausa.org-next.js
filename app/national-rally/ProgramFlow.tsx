"use client";

import ReadMoreCard from "./ReadMoreCard";
import styles from "./NationalRally.module.css";

/** Program header: shown on the page above the "Read more" button. */
function Header() {
  return (
    <>
      <p className={styles.prRelease}>A RECOMMENDED ONE HOUR PROGRAM FLOW FOR</p>
      <h2 className={styles.prTitle}>NATIONAL JACKY LIANG DAY</h2>
      <p className={styles.prSubtitle}>
        December 12 – National Rally &amp; Memorial Gathering
        <br />
        Theme: Justice for Jacky. Safety and Dignity for All.
      </p>
    </>
  );
}

/** The full program, shown only in the popup. */
function Body() {
  return (
    <>
      <h3>1. OPENING &amp; GATHERING</h3>
      <p className={styles.prMeta}>00:00–00:05 | 5 Minutes</p>
      <ul>
        <li>Welcome participants and introduce the purpose of the gathering.</li>
        <li>Distribute yellow solidarity ribbons.</li>
        <li>Play uplifting and inspirational background music.</li>
        <li>
          Display banners and signs carrying the unified message:
          <br />
          <strong>JUSTICE FOR JACKY. SAFETY AND DIGNITY FOR ALL.</strong>
        </li>
        <li>Briefly explain the importance of nationwide solidarity and peaceful civic action.</li>
      </ul>

      <h3>2. REMEMBER JACKY</h3>
      <p className={styles.prMeta}>00:05–00:12 | 7 Minutes</p>
      <ul>
        <li>Present a brief introduction to Jacky Liang’s life, work, and family.</li>
        <li>Display his photograph and offer a moment of remembrance.</li>
        <li>Observe one minute or 42 seconds of silence in his honor.</li>
      </ul>

      <h3>3. SONGS OF SOLIDARITY</h3>
      <p className={styles.prMeta}>00:12–00:20 | 8 Minutes</p>
      <p>Music and community sing-along.</p>
      <p>Recommended songs:</p>
      <ul>
        <li>We Shall Overcome</li>
        <li>明天更美好</li>
        <li>Amazing Grace (solo)</li>
      </ul>
      <p>
        Invite a community choir, local musicians, or volunteer singers to lead the songs. Encourage everyone to sing
        together. The goal is a shared expression of solidarity, hope, and determination.
      </p>

      <h3>4. VOICES OF AMERICA</h3>
      <p className={styles.prMeta}>00:20–00:32 | 12 Minutes</p>
      <p>Invite representatives from different communities and backgrounds to speak:</p>
      <ul>
        <li>Chinese American community leaders</li>
        <li>African American, Latino, Jewish and other ethnic community representatives</li>
        <li>Elected officials</li>
        <li>Civil rights and community organizations</li>
        <li>Ordinary participants</li>
      </ul>
      <p>Suggested themes:</p>
      <ul>
        <li>Every person deserves to feel safe.</li>
        <li>Violence against anyone concerns all of us.</li>
        <li>Justice and accountability must be pursued.</li>
        <li>Communities must stand together to prevent future tragedies.</li>
        <li>Something must change!</li>
      </ul>
      <p>Keep each speaker to approximately 1–2 minutes.</p>

      <h3>5. WE DEMAND ACTION</h3>
      <p className={styles.prMeta}>00:32–00:42 | 10 Minutes</p>
      <p>Present the community’s shared demands:</p>
      <ol>
        <li>
          <strong>Justice and Accountability:</strong> A fair and thorough investigation and accountability under the
          law.
        </li>
        <li>
          <strong>Public Safety:</strong> Meaningful improvements to safety on public transportation and in
          neighborhoods and public spaces.
        </li>
        <li>
          <strong>Community Protection:</strong> Stronger cooperation among law enforcement, public officials, and
          community organizations.
        </li>
        <li>
          <strong>Equal Dignity:</strong> An end to violence, discrimination, and indifference toward vulnerable
          communities.
        </li>
        <li>
          <strong>Sustained Civic Action:</strong> Concrete steps to prevent similar tragedies and protect everyone.
        </li>
      </ol>

      <h3>6. THE PEOPLE’S VOICE &amp; PLEDGE</h3>
      <p className={styles.prMeta}>00:42–00:52 | 10 Minutes</p>
      <ul>
        <li>Invite 2–3 ordinary community members to share their personal thoughts and concerns.</li>
        <li>Lead the audience in a collective Community Pledge.</li>
        <li>
          Invite participants to sign a Community Commitment Wall or other documents, sharing their hopes and
          commitments for a safer America.
        </li>
      </ul>
      <p>Suggested Community Pledge:</p>
      <blockquote className={styles.prQuote}>
        “I stand against violence.
        <br />
        I stand for justice.
        <br />
        I stand for human dignity.
        <br />
        I believe everyone deserves to live without fear.
        <br />I will do my part to build a safer and more compassionate community.”
      </blockquote>

      <h3>7. UNITED WE STAND – CLOSING</h3>
      <p className={styles.prMeta}>00:52–01:00 | 8 Minutes</p>
      <ul>
        <li>Invite everyone to sing This Land Is Your Land.</li>
        <li>Ask all participants to raise their yellow ribbons together.</li>
        <li>Lead the crowd in the final rally chants.</li>
        <li>Take a large group photograph.</li>
      </ul>
      <p>Closing Message:</p>
      <blockquote className={styles.prQuote}>
        “We cannot bring Jacky back, but we can honor his life through action. Let us stand together, speak together,
        and work together to build a safer and better America for all.”
      </blockquote>
    </>
  );
}

export default function ProgramFlow() {
  return <ReadMoreCard header={<Header />} body={<Body />} label="Program flow: National Jacky Liang Day" />;
}
