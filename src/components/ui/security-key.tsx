import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import {
  Box,
  Cursor,
  Plate,
  Press,
  playSound,
  Ripple,
  Signal,
  useDemoTap,
  type Vec3,
} from "react-isokit";
import "react-isokit/styles.css";

// The "security key" figure of react-isokit's 21st.dev block, written for the Templar Wallet page (W/001b, the
// hardware section): the same laptop and the same key in its side port, but the key is a hardware wallet and the
// laptop runs Templar. The screen shows a payment waiting for its signature; touching the device's red button
// sends the signature up the cable into the laptop and the payment reads as signed. Touch again for the next one.
// Its colours come from the site's tokens (wallet.css, .hw-plate); sound stays off, as react-isokit ships it.

type State = "rest" | "signed" | "next";

/** strings only: the words travel from the Astro page to the island as props */
export interface SecurityKeyLabels {
  /** the whole figure, for assistive tech: what it shows and how to use it */
  label: string;
  hint: { sign: string; again: string };
  readout: Record<State, string>;
  press: { sign: string; again: string };
  screen: { title: string; amount: string; wait: string; signing: string; signed: string };
}

const EN: SecurityKeyLabels = {
  label:
    "A laptop running Templar Wallet with a hardware wallet in its side port. Touch the device's red button to sign the payment on the screen; touch it again to prepare the next one.",
  hint: { sign: "Touch the red button", again: "Touch for the next payment" },
  readout: { rest: "waiting for the signature", signed: "signed on the device", next: "new payment · waiting" },
  press: { sign: "Touch the device's red button to sign", again: "Prepare the next payment" },
  screen: { title: "Send", amount: "0.0025 BTC", wait: "confirm on the device", signing: "signing", signed: "payment signed" },
};

const BASE = { x: 0, y: 0, z: 0, w: 184, d: 108, h: 8 };
const DECK = { x: 14, y: 20, z: BASE.h, w: 104, d: 70, h: 7 };
const LID = { x: DECK.x, y: DECK.y, z: DECK.z + DECK.h, w: DECK.w, d: 4, h: 64 };
const SCREEN = { x: 5, y: 5, w: LID.w - 10, h: 51 };
const PORT_Z = DECK.z + DECK.h / 2;
const KEY = { x: DECK.x + DECK.w + 4, y: 54, z: PORT_Z - 2.8, w: 50, d: 24, h: 5.6 };
const PLUG = { x: DECK.x + DECK.w, y: KEY.y + 9, z: PORT_Z - 1.5, w: 4, d: 6, h: 3 };
const DISC = { x: KEY.x + 17, y: KEY.y + 4.5, z: KEY.z + KEY.h, w: 15, d: 15, h: 1.6 };
const DISC_TOP: Vec3 = [DISC.x + DISC.w / 2, DISC.y + DISC.d / 2, DISC.z + DISC.h];
const LANE_X = DECK.x + DECK.w - 4;
// the status ring on the laptop's screen, in the lid's own face coordinates
const RING = { x: SCREEN.x + SCREEN.w / 2, y: 35, r: 5 };
const SURFACE = LID.y + LID.d + 0.4;
const RING_Z = LID.z + LID.h - RING.y;
// the signature: from the button, along the key, through the port, up the lid to the ring
const SIGNATURE: readonly Vec3[] = [
  DISC_TOP,
  [KEY.x + 1, DISC_TOP[1], KEY.z + KEY.h + 0.4],
  [LANE_X, DISC_TOP[1], DECK.z + DECK.h + 0.4],
  [LANE_X, SURFACE + 2, DECK.z + DECK.h + 0.4],
  [LANE_X, SURFACE, DECK.z + DECK.h + 4],
  [LANE_X, SURFACE, RING_Z],
  [LID.x + RING.x + RING.r + 2, SURFACE, RING_Z],
];
const CHECK = `M${RING.x - 2.4} ${RING.y + 0.2}l1.7 1.7 3.2-3.4`;
const KEYS = Array.from({ length: 36 }, (_, k) => ({
  k,
  x: 11.6 + (k % 12) * 6.8,
  y: 9 + Math.floor(k / 12) * 6.8,
}));
const SIGNAL_DELAY_MS = 80;
const SIGNAL_MS = 620;
const ARRIVAL_MS = SIGNAL_DELAY_MS + SIGNAL_MS;
const ARRIVAL = { "--sk-arrive": `${ARRIVAL_MS}ms` } as CSSProperties;
const IMMEDIATE = { "--sk-arrive": "0ms" } as CSSProperties;

export default function SecurityKey({ labels = EN }: { labels?: SecurityKeyLabels }) {
  const [state, setState] = useState<State>("rest");
  const [step, setStep] = useState(0);
  const arrival = useRef(0);
  const stop = useRef(() => {});
  const clip = useId().replace(/[^\w-]/g, "");
  useEffect(
    () => () => {
      window.clearTimeout(arrival.current);
      stop.current();
    },
    [],
  );

  const signed = state === "signed";
  const touch = (audible: boolean) => {
    window.clearTimeout(arrival.current);
    stop.current();
    if (audible && !signed) {
      stop.current = playSound("process");
      arrival.current = window.setTimeout(() => {
        stop.current();
        stop.current = playSound("success");
      }, ARRIVAL_MS);
    }
    if (audible && signed) stop.current = playSound("toggle");
    setState(signed ? "next" : "signed");
    setStep((step + 1) % 4);
  };
  const demo = useDemoTap(
    () => {
      if (state === "rest") touch(false);
    },
    { delay: 1100 },
  );
  const press = () => {
    demo.dismiss();
    touch(true);
  };
  const aiming = demo.phase === "aim" || demo.phase === "press";
  const s = labels.screen;

  return (
    <Plate
      {...demo.plate}
      hint={signed ? labels.hint.again : labels.hint.sign}
      readout={labels.readout[state]}
      credit={false}
      className="hw-plate"
      data-signed={signed}
      style={signed ? ARRIVAL : IMMEDIATE}
      fit={[BASE, { ...LID, z: 0, h: LID.z + LID.h }, KEY]}
      aspect={1.25}
      label={labels.label}
    >
      <g ref={demo.ref}>
        <Box
          {...BASE}
          r={10}
          top={[
            [8, 8],
            [BASE.w - 8, 8],
            [8, BASE.d - 8],
            [BASE.w - 8, BASE.d - 8],
          ].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} className="ik-fill" cx={cx} cy={cy} r={1.6} />
          ))}
        />
        <Box
          {...DECK}
          r={5}
          top={
            <>
              <path className="ik-detail" d={`M4 ${LID.d + 2}h${DECK.w - 8}`} />
              {KEYS.map((key) => (
                <rect key={key.k} className="ik-detail" x={key.x} y={key.y} width={5.6} height={5.6} rx={1} />
              ))}
              <rect className="ik-detail" x={11.6} y={29.4} width={12.4} height={5.6} rx={1} />
              <rect className="ik-detail" x={25.2} y={29.4} width={53.6} height={5.6} rx={1} />
              <rect className="ik-detail" x={80} y={29.4} width={12.4} height={5.6} rx={1} />
              <rect className="ik-detail" x={33} y={41} width={38} height={22} rx={2.4} />
            </>
          }
          front={<path className="ik-detail" d={`M${DECK.w / 2 - 9} 1.4h18`} />}
          side={
            <>
              <rect className="ik-well" x={38} y={2} width={9} height={3} rx={0.8} />
              <circle className="ik-fill" cx={54} cy={3.5} r={0.9} />
            </>
          }
        />
        <Box
          {...LID}
          r={2}
          front={
            <>
              <defs>
                <clipPath id={`${clip}-screen`}>
                  <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx={3} />
                </clipPath>
              </defs>
              <circle className="ik-fill" cx={LID.w / 2} cy={2.5} r={0.9} />
              <rect className="ik-screen" x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx={3} />
              <g clipPath={`url(#${clip}-screen)`}>
                {/* the payment waiting on the screen */}
                <text className="ik-screen-text ik-dim" x={RING.x} y={13.5} fontSize={4.4} textAnchor="middle">
                  {s.title}
                </text>
                <text className="ik-screen-text sk-amount" x={RING.x} y={24} fontSize={7} textAnchor="middle">
                  {s.amount}
                </text>
                <g key={`ring-${step}`}>
                  {signed ? (
                    <>
                      <circle className="sk-ring sk-wait sk-until" cx={RING.x} cy={RING.y} r={RING.r} />
                      <g className="sk-from">
                        <circle className="sk-ring" cx={RING.x} cy={RING.y} r={RING.r} />
                        <path className="sk-ring sk-check" d={CHECK} />
                      </g>
                    </>
                  ) : (
                    <circle className="sk-ring sk-wait" cx={RING.x} cy={RING.y} r={RING.r} />
                  )}
                </g>
                <g key={`status-${step}`}>
                  {signed ? (
                    <>
                      <text className="ik-screen-text ik-dim sk-until" x={RING.x} y={51.5} fontSize={4.8} textAnchor="middle">
                        {s.signing}
                      </text>
                      <text className="ik-screen-text sk-from" x={RING.x} y={51.5} fontSize={4.8} textAnchor="middle">
                        {s.signed}
                      </text>
                    </>
                  ) : (
                    <g className="ik-enter">
                      <text className="ik-screen-text" x={RING.x} y={51.5} fontSize={4.8} textAnchor="middle">
                        {s.wait}
                      </text>
                    </g>
                  )}
                </g>
              </g>
              <path className="ik-detail" d={`M${LID.w / 2 - 12} ${LID.h - 4}h24`} />
            </>
          }
        />

        <Box {...PLUG} r={0.8} />
        {/* the hardware wallet: a small screen, the button, a lanyard hole */}
        <Box
          {...KEY}
          r={4}
          top={
            <>
              <rect className="ik-screen" x={4} y={6} width={9} height={12} rx={1.5} />
              <circle className="ik-detail" cx={DISC.x - KEY.x + DISC.w / 2} cy={KEY.d / 2} r={DISC.w / 2 + 2.4} />
              <circle className="ik-well" cx={KEY.w - 6} cy={KEY.d / 2} r={2.8} />
            </>
          }
          side={<path className="ik-detail" d={`M3 ${KEY.h / 2}h${KEY.d - 6}`} />}
        />
        {state === "rest" && !aiming ? (
          <Ripple x={DISC.x} y={DISC.y} z={DISC.z} w={DISC.w} d={DISC.d} r={DISC.w / 2} />
        ) : null}
        <Press label={signed ? labels.press.again : labels.press.sign} onPress={press} data-hot={!signed} className="sk-disc">
          <g>
            <Box
              {...DISC}
              r={DISC.w / 2}
              top={
                <>
                  <circle className="ik-detail" cx={DISC.w / 2} cy={DISC.d / 2} r={3.8} />
                  <circle className="ik-detail" cx={DISC.w / 2} cy={DISC.d / 2} r={1.8} />
                </>
              }
            />
          </g>
        </Press>
        {signed ? <Signal key={step} points={SIGNATURE} delay={SIGNAL_DELAY_MS} duration={SIGNAL_MS} /> : null}
        <Cursor at={DISC_TOP} phase={demo.phase} />
      </g>
    </Plate>
  );
}
