#!/usr/bin/env python3
"""Hero background: two wide bundles that sweep in from the sides and turn downward, staying wide
all the way to the bottom edge. No funnel, no thin merged trunk: at the bottom the two fans cover
the full width, so the first screen reads as full. Deterministic, no randomness.

Within a bundle the lines never cross: the line entering highest turns down furthest inside, the
line entering lowest turns down at the outer edge, so the paths nest like an onion."""

W, H = 1440, 900
N = 24                 # lines per bundle
Y_TOP, Y_BOT = 0.07, 0.63      # entry band, as a fraction of H
X_IN, X_OUT = 0.485, 0.02      # turn x of the innermost / outermost line (left bundle)
RUN = 320              # how long the horizontal run stays flat before the turn
DROP = 170             # how far below the turn the curve is still bending
PERIOD = 11.0          # seconds for one full flow cycle


def line(side, i):
    t = i / (N - 1)
    y = (Y_TOP + (Y_BOT - Y_TOP) * t) * H
    k = X_IN + (X_OUT - X_IN) * t
    x = k * W if side == "l" else (1 - k) * W
    sx = -60 if side == "l" else W + 60
    c1x = x - RUN if side == "l" else x + RUN
    return (f"M{sx} {y:.1f}C{c1x:.1f} {y:.1f} {x:.1f} {y + DROP:.1f} {x:.1f} {H + 80}")


def width(i):
    """thick through the middle of the fan, thinner at its edges"""
    t = abs(i - (N - 1) / 2) / ((N - 1) / 2)
    return 2.5 - 1.2 * t


def opacity(i, flow):
    t = abs(i - (N - 1) / 2) / ((N - 1) / 2)
    return (0.72 - 0.34 * t) if flow else (0.26 - 0.13 * t)


def bundle(side, ident):
    defs = "\n".join(
        f'        <path id="{ident}{i}" d="{line(side, i)}" pathLength="1" vector-effect="non-scaling-stroke"/>'
        for i in range(N))
    base = "\n".join(
        f'      <use class="base" href="#{ident}{i}" stroke-width="{width(i):.2f}" stroke-opacity="{opacity(i, False):.2f}"/>'
        for i in range(N))
    flow = "\n".join(
        f'      <use class="flow" href="#{ident}{i}" stroke-width="{width(i):.2f}" stroke-opacity="{opacity(i, True):.2f}" style="--o:-{i * PERIOD / N:.2f}s"/>'
        for i in range(N))
    cls = "paths-orange" if side == "l" else "paths-green"
    return (f'    <svg class="paths-layer {cls}" viewBox="0 0 {W} {H}" preserveAspectRatio="none" fill="none" aria-hidden="true">\n'
            f'      <defs>\n{defs}\n      </defs>\n{base}\n{flow}\n    </svg>')


print(f'  <div class="paths" aria-hidden="true" style="--period:{PERIOD:.0f}s">')
print(bundle("l", "l"))
print(bundle("r", "r"))
print("  </div>")
