import {
  BookOpen,
  Home,
  ListChecks,
  type LucideIcon,
} from "lucide-react-native";

/** A place in the navigation pill: its route in src/app/(tabs) and what it is called. */
export type Place = { name: string; label: string; Icon: LucideIcon };

/** The places, in order, the same as the web app's bottom bar. Account is in the header. */
export const PLACES: Place[] = [
  { name: "index", label: "Home", Icon: Home },
  { name: "review", label: "Needs a look", Icon: ListChecks },
  { name: "records", label: "Records", Icon: BookOpen },
];
