import { FEATURED, getGame } from "@/lib/games";
import { money } from "@/lib/money";
import { RoundStage } from "@/components/round/round-stage";
import { RoundActions, WallBox } from "@/components/round/round-parts";
import { CountUp } from "@/components/ui/count-up";
import styles from "./home.module.css";

export function Hero() {
  const game = getGame(FEATURED);
  return (
    <RoundStage game={game} className={styles.hero}>
      <div className={styles.heroTop}>
        <h1>Knock the price down, then buy it</h1>
        <p className={styles.heroNote}>Brickbat is a game shop where every price is a wall of bricks. Play a thirty second round and take off what you break.</p>
      </div>
      <div className={styles.heroStage}>
        <WallBox />
        <p className={styles.heroPrice}>
          <span>Now</span> <CountUp to={game.price} />
        </p>
      </div>
      <div className={styles.heroTerms}>
        <dl>
          <div>
            <dt>Off each brick</dt>
            <dd>{money(game.brickCents)} a brick</dd>
          </div>
          <div>
            <dt>Play as often as</dt>
            <dd>Three rounds a day</dd>
          </div>
          <div>
            <dt>Your best price holds for</dt>
            <dd>24 hours</dd>
          </div>
        </dl>
        <div id="buy">
          <RoundActions />
        </div>
        <p className={styles.heroFine}>
          Prices are samples. Nothing here takes money.
        </p>
      </div>
    </RoundStage>
  );
}
