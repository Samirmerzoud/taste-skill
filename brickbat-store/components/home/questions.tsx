import styles from "./home.module.css";
import { Reveal } from "@/components/ui/reveal";

const QUESTIONS: [string, string][] = [
  ["Can I play before buying?", "Yes. Every round is free, three of them a day for each game, and you never enter payment details to play."],
  ["Do I have to play to buy?", "No. Buy at the full price. The round is a way to pay less, not a toll to get in."],
  ["What happens when a ball is lost?", "The round carries on, one ball comes back, and six tenths of a second comes off the clock. Losing every ball ends the round."],
  ["How long does a held price last?", "Twenty four hours from the round that set it. After that the wall stands at full price again."],
  ["What happens to my prices between visits?", "They are kept in this browser only. Clearing your browser data removes them."],
];

export function Questions() {
  return (
    <section id="questions" className={styles.section} aria-labelledby="questions-title">
      <Reveal className={styles.inner} stagger>
        <div className={styles.heading}>
          <h2 id="questions-title">Questions</h2>
        </div>
        <ul className={styles.questions}>
          {QUESTIONS.map(([question, answer]) => (
            <li key={question}>
              <h3>{question}</h3>
              <p>{answer}</p>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
