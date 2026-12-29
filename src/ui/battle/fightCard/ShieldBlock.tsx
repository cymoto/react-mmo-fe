/**
 * The block: a shield raised in front of the defender, drawn over them in the
 * fight card on every arrow they parry (see ParryCard in FightCard.tsx).
 * It's a picture (public/art/effects/shield-block.svg, drawn by
 * scripts/draw-card-effects.mjs) with a CSS animation: it swings up from low
 * down, slams into place in front of the body with a white flash, holds a
 * moment, then lowers and fades. The card gives it a new key on each block,
 * and a new key makes React draw it afresh, so the animation plays again.
 */
export const ShieldBlock = () => {
  return (
    <span className="shield-block" aria-hidden="true">
      <img src="/art/effects/shield-block.svg" alt="" />
      <span className="shield-block-flash" />
    </span>
  )
}
