import {Check, Clipboard, Link, Terminal} from "lucide-react";
import {QRCodeSVG} from "qrcode.react";
import Button from "@/components/Button/Button.tsx";
import {getCurlCommand, getDropUrl, timeUntil, when} from "../utils.ts";
import CopyField from "./CopyField.tsx";
import useCopied from "@/hooks/useCopied.ts";
import useMediaQuery from "../../../hooks/useMediaQuery.ts";
import "./CreatedView.scss";

/** What the drop just created will do: told back under its code, so the sender knows what they made. */
export interface CreatedInfo {
    // Picks the curl command: a file's adds -LOJ.
    type: "text" | "file";
    expiresAt: string;
    maxViews: number | null;
    deletable: boolean;
}

interface CreatedViewProps {
    code: string;
    info: CreatedInfo | null;
    onDone: () => void;
}

export default function CreatedView({code, info, onDone}: CreatedViewProps) {
    const [copied, copy] = useCopied();
    // A pointer that hovers clicks; a finger taps.
    const verb = useMediaQuery("(hover: hover)") ? "Click" : "Tap";

    return (
        <div className="expedite_created">
            <div className="expedite_created-share">
                <p className="text-small">Your drop code</p>
                <button className="expedite_code-display" data-copied={copied !== null} onClick={() => copy("code", code)}>
                    <span className="expedite_code-text">{code}</span>
                    {copied ? <Check size={18} /> : <Clipboard size={18} />}
                </button>
                <p className="text-small">
                    {copied ? "Copied!" : `${verb} to copy the code`}
                </p>
                <CopyField
                    value={getDropUrl(code)}
                    label="The drop's link"
                    copyLabel="Copy the link"
                    icon={Link}
                />
                {info && (
                    <CopyField
                        value={getCurlCommand(code, info.type)}
                        label="A command to get the drop from a terminal"
                        copyLabel="Copy the command"
                        icon={Terminal}
                        small
                    />
                )}

                {info && (
                    <p className="expedite_created-summary">
                        <span>Expires {when(info.expiresAt)} (in {timeUntil(info.expiresAt)})</span>
                        <span>{info.maxViews == null ? "No view limit" : info.maxViews === 1 ? "Can be opened once" : `Can be opened ${info.maxViews} times`}</span>
                        <span>{info.deletable ? "The recipient can delete it" : "The recipient can't delete it"}</span>
                    </p>
                )}
            </div>

            {/* The link, for a phone's camera (issue #70). Dark on white in every theme: some scanners can't read a light
                code on a dark ground. */}
            <figure className="expedite_qr">
                <QRCodeSVG
                    className="expedite_qr-code"
                    value={getDropUrl(code)}
                    size={168}
                    marginSize={3}
                    bgColor="#ffffff"
                    fgColor="#1a1a1a"
                    title="QR code of the drop's link"
                />
                <figcaption className="text-caption">Scan to open it on another device</figcaption>
            </figure>

            <Button variant="main" className="expedite_btn-full" onClick={onDone}>
                Done
            </Button>

            <p className="text-caption">Copy the code or the link now: this page won't show them again.</p>
        </div>
    );
}