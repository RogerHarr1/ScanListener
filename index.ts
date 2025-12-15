import { IInputs, IOutputs } from "./generated/ManifestTypes";

export class ScanListener implements ComponentFramework.StandardControl<IInputs, IOutputs> {
    private _notifyOutputChanged!: () => void;
    private _container!: HTMLDivElement;
    private _input!: HTMLInputElement;

    private buffer = "";
    private sampleoutput = "";
    private scancount = 0;
    private clearSignalSeen: number | null = null;

    private enabled = true;
    private autoFocus = true;
    private maxLength = 256;


    public init(
        context: ComponentFramework.Context<IInputs>,
        notifyOutputChanged: () => void,
        _state: ComponentFramework.Dictionary,
        container: HTMLDivElement
    ): void {
        this._notifyOutputChanged = notifyOutputChanged;
        this._container = container;

        this._input = document.createElement("input");
        this._input.type = "text";
        this._input.style.position = "absolute";
        this._input.style.opacity = "0";
        this._input.style.pointerEvents = "none";
        this._input.style.height = "0";
        this._input.style.width = "0";
        this._input.autocomplete = "off";

        this._container.appendChild(this._input);
        this.attachListeners();

        this.updateConfig(context);
        this.ensureFocus();
    }

    private attachListeners(): void {
        this._input.addEventListener("keydown", (ev: KeyboardEvent) => {
            if (!this.enabled) {
                return;
            }

            if (ev.key === "Enter") {
                ev.preventDefault();
                this.commitBuffer();
                return;
            }

            if (ev.ctrlKey || ev.metaKey || ev.altKey) {
                return;
            }

            if (ev.key.length !== 1) {
                return;
            }

            if (this.buffer.length < this.maxLength) {
                this.buffer += ev.key;
            }
        });

        this._container.addEventListener("click", () => this.ensureFocus());
    }

    private ensureFocus(): void {
        if (!this.autoFocus || !this.enabled) {
            return;
        }

        setTimeout(() => {
            try {
                this._input.focus({ preventScroll: true });
            } catch {
                // ignore focus errors
            }
        }, 0);
    }

    private commitBuffer(): void {
        const trimmed = this.buffer.trim();
        this.buffer = "";
        this.sampleoutput = trimmed;
        this.scancount += 1;
        this._notifyOutputChanged();
        this.ensureFocus();
    }

    private clearAll(): void {
        this.buffer = "";
        this.sampleoutput = "";
        this._notifyOutputChanged();
        this.ensureFocus();
    }

    private updateConfig(context: ComponentFramework.Context<IInputs>): void {
        this.enabled = context.parameters.Enabled.raw !== false;
        this.autoFocus = context.parameters.AutoFocus.raw !== false;
        this.maxLength = context.parameters.MaxLength.raw ?? 256;

        const clearSignal = context.parameters.ClearSignal.raw ?? 0;
        if (this.clearSignalSeen === null) {
            this.clearSignalSeen = clearSignal;
        } else if (clearSignal !== this.clearSignalSeen) {
            this.clearSignalSeen = clearSignal;
            this.clearAll();
        }
    }

    public updateView(context: ComponentFramework.Context<IInputs>): void {
        this.updateConfig(context);
        this.ensureFocus();
    }

    public getOutputs(): IOutputs {
        return {
            sampleoutput: this.sampleoutput,
            scancount: this.scancount,
        };
    }

    public destroy(): void {
        if (this._input && this._input.parentElement) {
            this._input.parentElement.removeChild(this._input);
        }
    }
}
