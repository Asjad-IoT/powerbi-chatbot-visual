"use strict";

import powerbi from "powerbi-visuals-api";
import IVisualHost = powerbi.extensibility.IVisualHost;
import { formattingSettings } from "powerbi-visuals-utils-formattingmodel";

export class VisualSettings {
    public dataView: powerbi.DataView | undefined;
    public apiSettings: ApiSettings = new ApiSettings();
    public chatSettings: ChatSettings = new ChatSettings();
    public styleSettings: StyleSettings = new StyleSettings();
    public dataReductionCustomization: DataReductionCustomization = new DataReductionCustomization();

    public static parse(objects: any, dataView: powerbi.DataView | undefined): VisualSettings {
        const settings = new VisualSettings();
        settings.dataView = dataView;
        settings.apiSettings = ApiSettings.parse(objects);
        settings.chatSettings = ChatSettings.parse(objects);
        settings.styleSettings = StyleSettings.parse(objects);
        settings.dataReductionCustomization = DataReductionCustomization.parse(objects);
        return settings;
    }
}

export class ApiSettings {
    public apiKey: string = "";
    public apiEndpoint: string = "";
    public systemPrompt: string = "You are a helpful AI assistant in a custom visual within Powerbi that analyzes Power BI data and provides concise, accurate insights based solely on the data context provided. Do not suggest DAX queries or external actions; provide solid, data-driven answers and keep it really short and to the point..";

    public static parse(objects: any): ApiSettings {
        const settings = new ApiSettings();
        if (objects && objects["apiSettings"]) {
            const api = objects["apiSettings"];
            settings.apiKey = api["apiKey"] || settings.apiKey;
            settings.apiEndpoint = api["apiEndpoint"] || settings.apiEndpoint;
            settings.systemPrompt = api["systemPrompt"] || settings.systemPrompt;
        }
        return settings;
    }
}

export class ChatSettings {
    public maxTokens: number = 1000;
    public temperature: number = 0.7;

    public static parse(objects: any): ChatSettings {
        const settings = new ChatSettings();
        if (objects && objects["chatSettings"]) {
            const chat = objects["chatSettings"];
            settings.maxTokens = chat["maxTokens"] || settings.maxTokens;
            settings.temperature = chat["temperature"] || settings.temperature;
        }
        return settings;
    }
}

export class StyleSettings {
    public primaryColor: any = { solid: { color: "#0078d4" } };
    public backgroundColor: any = { solid: { color: "#ffffff" } };
    public buttonSize: number = 50;
    public buttonIcon: string = "💬";
    public isCollapsed: boolean = false;
    public chatTitle: string = "AI Data Assistant";

    public static parse(objects: any): StyleSettings {
        const settings = new StyleSettings();
        if (objects && objects["styleSettings"]) {
            const style = objects["styleSettings"];
            settings.primaryColor = style["primaryColor"] || settings.primaryColor;
            settings.backgroundColor = style["backgroundColor"] || settings.backgroundColor;
            settings.buttonSize = style["buttonSize"] || settings.buttonSize;
            settings.buttonIcon = style["buttonIcon"] || settings.buttonIcon;
            settings.isCollapsed = style["isCollapsed"] !== undefined ? style["isCollapsed"] : settings.isCollapsed;
            settings.chatTitle = style["chatTitle"] || settings.chatTitle;
        }
        return settings;
    }
}

export class DataReductionCustomization {
    public rowCount: number = 30000;
    public columnCount: number = 2000;

    public static parse(objects: any): DataReductionCustomization {
        const settings = new DataReductionCustomization();
        if (objects && objects["dataReductionCustomization"]) {
            const reduction = objects["dataReductionCustomization"];
            settings.rowCount = Math.max(15, Math.min(30000, reduction["rowCount"] || settings.rowCount));
            settings.columnCount = Math.max(1, Math.min(2000, reduction["columnCount"] || settings.columnCount));
        }
        return settings;
    }
}

export class DataReductionCardSettings {
    public name: string = "dataReductionCustomization";
    public displayName: string = "Data Reduction";
    public slices: formattingSettings.Slice[] = [
        new formattingSettings.NumUpDown({
            name: "rowCount",
            displayName: "Row Reduction",
            description: "Number of rows to fetch (15-30,000)",
            value: 30000,
        }),
        new formattingSettings.NumUpDown({
            name: "columnCount",
            displayName: "Column Reduction",
            description: "Number of columns to fetch (1-2,000)",
            value: 2000,
        }),
    ];
}

export class GeneralSettingsCard {
    public name: string = "General";
    public displayName: string = "General";
    public slices: formattingSettings.Slice[] = [];
}

export function getFormattingModel(): formattingSettings.Cards[] {
    return [
        new DataReductionCardSettings(),
        new GeneralSettingsCard()
    ];
}