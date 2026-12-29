/**
 * Version 36 to 37: money became a BigInt (see economy/money.ts), so it can count
 * all the way up to red diamonds without rounding. Before, the wallet was a plain
 * number of copper. This turns the wallet (copper) and the "while you were away"
 * report's copper into BigInts, dropping any part of a copper.
 *
 * Saves from 37 on write a BigInt as { "$bigint": "digits" } (see bigintJson.ts);
 * a version 36 save, written before that, has plain numbers.
 *
 * Like every upgrade, this must keep doing exactly the same thing forever.
 */
import { isRecord, type SaveData } from '../saveData'

/** A version 36 save with its money as BigInts. */
export const upgradeToVersion37 = (data: SaveData): SaveData => {
  const awayEarnings = isRecord(data.awayEarnings) ? { ...data.awayEarnings, copper: asBigInt(data.awayEarnings.copper) } : data.awayEarnings
  return { ...data, copper: asBigInt(data.copper), awayEarnings, version: 37 }
}

/** A whole-number BigInt for a saved number of copper; anything else (a broken save) stays as it was. */
const asBigInt = (value: unknown): unknown => {
  return typeof value === 'number' && Number.isFinite(value) ? BigInt(Math.floor(value)) : value
}
