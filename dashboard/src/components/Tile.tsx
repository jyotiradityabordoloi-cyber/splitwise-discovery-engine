import { Banknote, Calculator, CheckCheck, CloudOff, HandCoins, Hourglass, MessageCircle, PenLine, ReceiptText, Tag, Users, UtensilsCrossed, type LucideIcon } from 'lucide-react';

// A small coloured picture at the start of a row, like the category picture on an expense. The same problem has the same picture on every page.

const LOOK: Record<string, [LucideIcon, string]> = {
  add: [PenLine, 'bg-tile-grey'], split: [UtensilsCrossed, 'bg-tile-lime'], amount: [Calculator, 'bg-tile-blue'], who: [Users, 'bg-tile-lilac'], ask: [MessageCircle, 'bg-tile-peach'],
  pay: [Banknote, 'bg-mint'], paid: [CheckCheck, 'bg-mint'], avoid: [HandCoins, 'bg-tile-peach'], app: [CloudOff, 'bg-tile-grey'], final: [Hourglass, 'bg-tile-lilac'], price: [Tag, 'bg-tile-lime'], post: [ReceiptText, 'bg-tile-grey'],
};
// The steps, reasons and problem areas use different names for the same thing.
const SAME: Record<string, string> = {
  check_amount: 'amount', doubt_numbers: 'amount', trust: 'amount', who_to_pay: 'who', who_pays_whom_confusion: 'who', mark_paid: 'paid', cannot_settle_one_bill: 'paid', close: 'paid',
  unwilling_to_pay: 'avoid', awkward_to_ask: 'ask', app_unreliable: 'app', split_disagreement: 'split', payment_friction: 'pay', bill_not_final: 'final',
};

export function Tile({ of }: { of: string }) {
  const [Icon, look] = LOOK[SAME[of] ?? of] ?? LOOK.post;
  return <span className={`grid h-12 w-10 shrink-0 place-items-center rounded-sm text-ink ${look}`} aria-hidden><Icon size={21} strokeWidth={2} /></span>;
}
