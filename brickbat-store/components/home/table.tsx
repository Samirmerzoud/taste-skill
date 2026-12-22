import Link from "next/link";
import { floorPrice, GAMES } from "@/lib/games";
import { money } from "@/lib/money";
import { BrickPrice } from "@/components/ui/brick-price";
import styles from "./home.module.css";
import { Reveal } from "@/components/ui/reveal";

export function Table() {
  const rows = GAMES.map((game) => ({ game, floor: floorPrice(game) })).sort((a, b) => a.floor - b.floor);

  return (
    <section id="floors" className={styles.section} aria-labelledby="floors-title">
      <Reveal className={styles.inner} stagger>
        <div className={styles.heading}>
          <h2 id="floors-title">How low each wall can go</h2>
          <p>
            The floor is what is left when every brick has gone, and the shop never sells below it. A good round
            stops well short of it.
          </p>
        </div>
        <table className={styles.table}>
          <caption className="sr-only">Each game with its full price, the most a brick takes off, and the lowest price the wall can reach</caption>
          <thead>
            <tr>
              <th scope="col">Game</th>
              <th scope="col">Full price</th>
              <th scope="col">Off each brick</th>
              <th scope="col">Lowest it can go</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ game, floor }) => (
              <tr key={game.slug}>
                <th scope="row">
                  <Link href={`/games/${game.slug}/`}>{game.title}</Link>
                </th>
                <td data-label="Full price">{money(game.price * 100)}</td>
                <td data-label="Off each brick">{money(game.brickCents)}</td>
                <td className={styles.floor} data-label="Lowest it can go">
                  <BrickPrice cents={floor} />
                  <span>{money(floor)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Reveal>
    </section>
  );
}
