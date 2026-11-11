import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const buttonVariants = cva(
  "group/button cursor-pointer inline-flex shrink-0 items-center justify-center rounded-4xl text-sm font-medium whitespace-nowrap select-none focus-visible:outline-3 outline-offset-2 outline-border-control-focus  disabled:pointer-events-none aria-invalid:ring-[3px] aria-invalid:ring-oklch(0.577 0.245 27.325)/20 dark:aria-invalid:border-oklch(0.577 0.245 27.325)/50 dark:aria-invalid:ring-oklch(0.577 0.245 27.325)/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-12 dark:border-oklch(1 0 0 / 10%) dark:focus-visible:border-oklch(0.556 0 0) dark:focus-visible:ring-oklch(0.556 0 0)/50 dark:aria-invalid:border-oklch(0.704 0.191 22.216) dark:aria-invalid:ring-oklch(0.704 0.191 22.216)/20 dark:dark:aria-invalid:border-oklch(0.704 0.191 22.216)/50 dark:dark:aria-invalid:ring-oklch(0.704 0.191 22.216)/40",
  {
    variants: {
      variant: {
        default:
          "bg-fill-control-primary-default font-primary border border-border-control-on-primary-default text-body leading-normal font-bold tracking-normal text-text-icon-control-on-primary rounded-1000 hover:bg-fill-control-primary-hover disabled:text-disabled-disabled-strong active:bg-fill-control-primary-pressed disabled:bg-disabled-disabled disabled:border-disabled-disabled dark:bg-oklch(0.922 0 0) dark:text-oklch(0.205 0 0) dark:hover:bg-oklch(0.922 0 0)/80",
        outline:
          "font-primary leading-normal font-bold tracking-normal border-2 border-border-control-neutral text-text-icon-control-neutral rounded-1000 bg-fill-control-zero hover:bg-fill-control-overlay-tonal-hover active:bg-fill-control-overlay-tonal-press disabled:border-disabled-disabled-strong disabled:text-disabled-disabled-strong",
        secondary:
          "bg-oklch(0.97 0 0) text-oklch(0.205 0 0) hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-oklch(0.97 0 0) aria-expanded:text-oklch(0.205 0 0) dark:bg-oklch(0.269 0 0) dark:text-oklch(0.985 0 0) dark:aria-expanded:bg-oklch(0.269 0 0) dark:aria-expanded:text-oklch(0.985 0 0)",
        ghost:
          "font-primary leading-normal font-bold text-text-icon-control-primary rounded-1000 hover:bg-fill-control-overlay-tonal-hover active:bg-fill-control-overlay-tonal-press [&_svg]:text-text-icon-control-neutral disabled:text-disabled-disabled-strong data-disabled:[&_svg]:text-disabled-disabled-strong aria-expanded:bg-oklch(0.97 0 0) aria-expanded:text-oklch(0.145 0 0)",
        destructive:
          "bg-oklch(0.577 0.245 27.325)/10 text-oklch(0.577 0.245 27.325) hover:bg-oklch(0.577 0.245 27.325)/20 focus-visible:border-oklch(0.577 0.245 27.325)/40 focus-visible:ring-oklch(0.577 0.245 27.325)/20 dark:bg-oklch(0.577 0.245 27.325)/20 dark:hover:bg-oklch(0.577 0.245 27.325)/30 dark:focus-visible:ring-oklch(0.577 0.245 27.325)/40 dark:bg-oklch(0.704 0.191 22.216)/10 dark:text-oklch(0.704 0.191 22.216) dark:hover:bg-oklch(0.704 0.191 22.216)/20 dark:focus-visible:border-oklch(0.704 0.191 22.216)/40 dark:focus-visible:ring-oklch(0.704 0.191 22.216)/20 dark:dark:bg-oklch(0.704 0.191 22.216)/20 dark:dark:hover:bg-oklch(0.704 0.191 22.216)/30 dark:dark:focus-visible:ring-oklch(0.704 0.191 22.216)/40",
        link: "text-oklch(0.205 0 0) underline-offset-4 hover:underline dark:text-oklch(0.922 0 0)",
        tonal:
          "bg-fill-control-tonal-default border border-border-control-medium-default text-text-icon-control-on-tonal rounded-1000 hover:bg-fill-control-tonal-hover active:bg-fill-control-tonal-pressed disabled:bg-disabled-disabled disabled:text-disabled-disabled-strong disabled:border-disabled-disabled data-disabled:bg-disabled-disabled data-disabled:cursor-default data-disabled:pointer-events-none",
        menu: "rounded-1000 text-caption-sm flex relative justify-start hover:bg-fill-control-overlay-neutral-hover hover:text-caption-md hover:cursor-pointer transition-all duration-300 ease-in-out aria-selected:bg-fill-control-overlay-tonal-hover aria-selected:text-caption-md! aria-selected:text-text-icon-control-on-tonal aria-selected:items-center dark:hover:bg-fill-control-tonal-hover",
        userActions:
          "rounded-200 ring-border-control-focus text-text-icon-control-neutral hover:bg-fill-control-overlay-tonal-hover hover:rounded-1000 active:bg-fill-control-tonal-pressed disabled:text-disabled-disabled-strong relative outline-0! hover:cursor-pointer disabled:bg-transparent",
        dropdown:
          "hover:bg-transparent active:bg-transparent data-pressed:bg-transparent",
        neutral:
          "text-caption-sm! bg-fill-control-neutral-subtle-default flex flex-row items-center border border-border-tonal-medium text-text-icon-content-secondary hover:bg-fill-control-neutral-subtle-hover active:bg-fill-control-neutral-subtle-pressed disabled:bg-disabled-disabled disabled:text-disabled-disabled-strong disabled:border-disabled-disabled data-pressed:bg-fill-control-primary-hover data-pressed:[&_svg]:text-text-icon-control-on-primary  data-pressed:border-none",
      },
      size: {
        default:
          "h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-6 gap-1 px-2.5 text-xs has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-10 py-4 px-6",
        md: "flex items-center max-h-20 gap-4 text-sm px-14 py-5 has-data-[icon=inline-start]:px-10 [&_svg:not([class*='size-'])]:size-10",
        lg: "flex h-24 gap-4 px-14 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-9",
        "icon-sm": "p-2 rounded-1000! size-16",
        "icon-md": "p-4 rounded-200!",
        "icon-lg": "p-6 rounded-300!",
        menu: "h-20 w-80 gap-4 px-4 aria-selected:w-fit aria-selected:py-5",
        userActions: "size-16",
      },
    },
    compoundVariants: [
      {
        variant: "default",
        size: "lg",
        className: "border-2",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={`${cn(buttonVariants({ variant, size, className }), "aria-selected:text-caption-md")}`}
      {...props}
    />
  );
}

export { Button, buttonVariants };
