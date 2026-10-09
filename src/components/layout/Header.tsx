import Image from "next/image";
import { Icon } from "./AppIcon";

export default function Header() {
  return (
    <header className="flex h-[86px] shrink-0 items-center justify-between border-b border-slate-200 bg-white px-8">
      <Image src="/logo.png" alt="Talent Cona" width={124} height={48} priority />
      <div className="flex items-center gap-5">
        <button type="button" aria-label="Notifications" className="text-slate-900">
          <Icon icon="mdi:bell-outline" className="size-6" />
        </button>
        <Image
          src="/images/avatar-john.png"
          alt="John's profile"
          width={32}
          height={32}
          className="size-8 rounded-full object-cover"
        />
      </div>
    </header>
  );
}
