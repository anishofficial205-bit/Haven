/**
 * Words that suggest someone may need help now, not in a few days. Checked on
 * the phone before a message to a professional is sent. It only offers the
 * helplines: it never blocks the message and never tells anyone.
 */
const SIGNS = [
  /suicid|kill(ing)? myself|end(ing)? my life|want to die|hurt(ing)? myself|self[- ]?harm|marna chaht/,
  /not safe|n't feel safe|unsafe|scared to go home|afraid to go home/,
  /(hit|hits|hitting|beat|beats|beating|hurting|raped?|attacked|forced|threaten(s|ed|ing)?|blackmail(s|ed|ing)?) me/,
  /(was|been|got|being) (raped|attacked|assaulted|blackmailed|followed home)/,
];

export function soundsUrgent(text: string) {
  const plain = text.toLowerCase().replace(/[‘’]/g, "'");
  return SIGNS.some((sign) => sign.test(plain));
}
