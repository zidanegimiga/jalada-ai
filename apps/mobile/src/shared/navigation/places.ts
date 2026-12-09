import {
  BookOpen,
  Home,
  ListChecks,
  MessageCircle,
  type LucideIcon,
} from "lucide-react-native";

/** A place in the navigation pill: its route in src/app/(tabs) and what it is called. */
export type Place = { name: string; label: string; Icon: LucideIcon };

const ASK: Place = { name: "ask", label: "Ask", Icon: MessageCircle };

/** The places, in order, the same as the web app's bottom bar. Account is in the header. */
export const PLACES: Place[] = [
  { name: "index", label: "Home", Icon: Home },
  { name: "review", label: "Needs a look", Icon: ListChecks },
  { name: "records", label: "Records", Icon: BookOpen },
  ASK,
];

/** The places to show: Ask only where the assistant is switched on, as on the web. */
export function placesFor(assistantOn: boolean): Place[] {
  return assistantOn ? PLACES : PLACES.filter((place) => place !== ASK);
}
