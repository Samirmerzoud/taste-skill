"use client";

import Link from "next/link";
import { PageShift } from "@/components/ui/page-shift";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Art } from "@/components/ui/art";
import { PriceWall } from "@/components/ui/price-wall";
import { getGame } from "@/lib/games";
import { money } from "@/lib/money";
import { placeOrder, priceFor, removeFromBag, useShop, type Order } from "@/lib/store";
import styles from "./bag.module.css";
import { Reveal } from "@/components/ui/reveal";

export default function BagPage() {
  const shop = useShop();
  const [sent, setSent] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const receipt = useRef<HTMLDivElement>(null);
  const order = sent ?? (shop.bag.length === 0 ? shop.order : null);

  useEffect(() => {
    if (sent) receipt.current?.focus();
  }, [sent]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    if (!name) {
      setError("Give the name for the order.");
      return;
    }
    if (!email.includes("@") || !email.includes(".")) {
      setError("Give an email with an @ in it, such as name@example.com.");
      return;
    }
    setError("");
    setSent(placeOrder(name, email));
  }

  const lines = shop.bag.map((slug) => getGame(slug));
  const total = lines.reduce((sum, game) => sum + priceFor(shop, game), 0);

  return (
  <PageShift>
    <section id="bag" className={styles.bagPage} aria-labelledby="bag-title">
      <Reveal className={styles.inner} stagger>
        {order ? (
          <div className={styles.receipt} ref={receipt} tabIndex={-1} role="status">
            <h1 id="bag-title">Order {order.number}</h1>
            <p className={styles.sentTo}>
              Saved for {order.name} at {order.email}
            </p>
            <ul className={styles.lines}>
              {order.lines.map((line) => (
                <li key={line.slug}>
                  <span>{getGame(line.slug).title}</span>
                  <b>{money(line.cents)}</b>
                </li>
              ))}
            </ul>
            <p className={styles.total}>
              Total <b>{money(order.lines.reduce((sum, line) => sum + line.cents, 0))}</b>
            </p>
            <p className={styles.sample}>
              This is a sample shop. No payment was taken, nothing was sent, and the order stays in this browser only.
            </p>
            <Link className="button" href="/games/" transitionTypes={["nav-back"]}>
              Back to the games
            </Link>
          </div>
        ) : (
          <>
            <div className={styles.heading}>
              <h1 id="bag-title">Your bag</h1>
              <p>Held prices last for twenty four hours from the round that set them.</p>
            </div>

            {lines.length === 0 ? (
              <div className={styles.empty}>
                <p>Your bag is empty. Play a round, or buy a game at its full price.</p>
                <Link className="button" href="/games/" transitionTypes={["nav-back"]}>
                  See the games
                </Link>
              </div>
            ) : (
              <>
                <ul className={styles.list}>
                  {lines.map((game) => (
                    <li key={game.slug} className={styles.item}>
                      <Link href={`/games/${game.slug}/`} className={styles.thumbLink} aria-label={game.title}>
                        <Art game={game} sizes="18vw" className={styles.thumb} />
                      </Link>
                      <div className={styles.info}>
                        <h2>
                          <Link href={`/games/${game.slug}/`}>{game.title}</Link>
                        </h2>
                        <p>{game.line}</p>
                        <button
                          type="button"
                          className="button quiet"
                          onClick={() => removeFromBag(game.slug)}
                        >
                          Remove {game.title}
                        </button>
                      </div>
                      <PriceWall game={game} className={styles.wall} />
                      <p className={styles.price}>{money(priceFor(shop, game))}</p>
                    </li>
                  ))}
                </ul>

                <p className={styles.total}>
                  Total <b>{money(total)}</b>
                </p>

                <form className={styles.form} onSubmit={submit} noValidate>
                  <h2>Place the order</h2>
                  <p className={styles.sample}>
                    This shop takes no payment. The order is written into this browser and nowhere else.
                  </p>
                  <div className={styles.fields}>
                    <label>
                      Name
                      <input name="name" type="text" autoComplete="name" required />
                    </label>
                    <label>
                      Email
                      <input name="email" type="email" autoComplete="email" required />
                    </label>
                  </div>
                  <p className={styles.error} role="alert">
                    {error}
                  </p>
                  <button className="button" type="submit">
                    Place the order
                  </button>
                </form>
              </>
            )}
          </>
        )}
      </Reveal>
    </section>
  </PageShift>
  );
}
