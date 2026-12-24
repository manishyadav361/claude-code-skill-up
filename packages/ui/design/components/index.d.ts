export type IconName = "search" | "pin" | "calendar" | "guests" | "bookmark" | "wifi" | "offline" | "pet" | "food" | "water" | "parking" | "cool" | "desk" | "key" | "chat" | "home" | "filter" | "down" | "left" | "right" | "plus" | "minus" | "check" | "close" | "phone" | "route" | "share" | "download" | "sort" | "bed" | "bath" | "photos" | "more" | "expand" | "clock";
export interface IconProps { name: IconName; size?: number; label?: string }
export interface ButtonProps { variant?: "primary" | "secondary" | "quiet"; size?: "md" | "sm"; icon?: IconName; wide?: boolean; disabled?: boolean; href?: string; type?: "button" | "submit"; onClick?: () => void; children?: any }
/** menu: opens a panel instead of switching on and off. */
export interface FilterButtonProps { selected?: boolean; menu?: boolean; icon?: IconName; onClick?: () => void; children?: any }
export interface FieldProps { label: string; type?: string; placeholder?: string; defaultValue?: string; hint?: string; error?: string; multiline?: boolean; rows?: number }
export interface SearchBarProps { where: string; dates: string; guests: string; compact?: boolean; action?: string; href?: string }
export interface RatingProps { value: string; count?: string }
/** facts: short phrases separated by ";". */
export interface StayCardProps { title: string; place: string; photo: string; photoAlt?: string; price: string; priceNote: string; facts?: string; rating?: string; reviews?: string; perk?: string; reason?: string; saved?: boolean; active?: boolean; layout?: "column" | "row"; href?: string }
/** x and y are percentages of the map. Without a price the pin is a dot. */
export interface MapPinProps { x: number; y: number; price?: string; label?: string; selected?: boolean }
/** lines: "Label|Amount" pairs separated by ";". */
export interface PriceSummaryProps { lines: string; total: string; totalLabel?: string }
export interface StatusLabelProps { tone?: "neutral" | "success" | "caution" | "info" | "danger"; children?: any }
export interface NoticeProps { title: string; tone?: "info" | "caution" | "success"; icon?: IconName; children?: any }
/** photos: "source|description" pairs separated by ";". children: one small button, bottom right. */
export interface PhotoCarouselProps { photos: string; label: string; start?: number; children?: any }
