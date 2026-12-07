// The fallback is a wave-local rule, evaluated against living enemies at impact.
export function airOnly(enemies,defs){return enemies.some(e=>e.hp>0&&defs[e.type]?.flying)&&!enemies.some(e=>e.hp>0&&!defs[e.type]?.flying);}
const NATIVE_AIR=new Set(['sniper','spear','promise2','waterqueen','waterdragon','recruit-dragon']);
export function nativeAir(a){return !!a.flying||NATIVE_AIR.has(a.unitId)||a.unitId==='tempest'&&a.form==='ranged';}
export function airDamageFactor(a,b,enemies,defs){if(!a.unitId||!b.type||!defs[b.type]?.flying||nativeAir(a))return 1;return airOnly(enemies,defs)?.25:0;}
