import {Search, X} from "lucide-react";
import {Link, useLocation} from "wouter";
import {isRouted, menuGroups, resolveHref} from "./nav.config.ts";
import {openPalette, preloadPalette} from "../Palette/host.ts";
import "./Navbar.scss";

type Props = {
    isOpen: boolean;
    onClose: () => void;
};

export default function NavDrawer({isOpen, onClose}: Props) {
    const [pathname] = useLocation();

    // Let the click register visually before the drawer slides away.
    const closeSoon = () => window.setTimeout(onClose, 100);

    return (
        <>
            <div
                className={"navdrawer_backdrop" + (isOpen ? " is-open" : "")}
                onClick={onClose}
                aria-hidden="true"
            />

            <aside className={"navdrawer" + (isOpen ? " is-open" : "")} aria-hidden={!isOpen}>
                <div className="navdrawer_head">
                    <button className="navdrawer_close" onClick={onClose} aria-label="Close navigation menu">
                        <X size={24} strokeWidth={1.9} />
                    </button>
                </div>

                <nav className="navdrawer_nav">
                    {/* The palette first, in its own group: it's an action, not a page. */}
                    <ul className="navdrawer_group">
                        <li>
                            <button
                                className="navdrawer_link"
                                onPointerDown={preloadPalette}
                                onClick={() => {
                                    onClose();
                                    openPalette();
                                }}
                            >
                                <span>Search</span>
                                <Search size={18} />
                            </button>
                        </li>
                    </ul>
                    {menuGroups.map((group, i) => (
                        <ul className="navdrawer_group" key={i}>
                            {group.map((item) => (
                                <li key={item.href}>
                                    {isRouted(item) ? (
                                        <Link href={item.href} className="navdrawer_link" onClick={closeSoon}>
                                            {item.label}
                                        </Link>
                                    ) : (
                                        <a
                                            href={resolveHref(item.href, pathname)}
                                            className="navdrawer_link"
                                            onClick={closeSoon}
                                            {...(item.external && {target: "_blank", rel: "noopener noreferrer"})}
                                        >
                                            {item.label}
                                        </a>
                                    )}
                                </li>
                            ))}
                        </ul>
                    ))}
                </nav>
            </aside>
        </>
    );
}
