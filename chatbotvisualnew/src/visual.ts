"use strict";

import powerbi from "powerbi-visuals-api";
import DataView = powerbi.DataView;
import IVisual = powerbi.extensibility.visual.IVisual;
import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import VisualObjectInstanceEnumeration = powerbi.VisualObjectInstanceEnumeration;
import EnumerateVisualObjectInstancesOptions = powerbi.EnumerateVisualObjectInstancesOptions;
import VisualDataChangeOperationKind = powerbi.VisualDataChangeOperationKind;
import VisualObjectInstance = powerbi.VisualObjectInstance;
import VisualObjectInstancesToPersist = powerbi.VisualObjectInstancesToPersist;

import { VisualSettings } from "./settings";

export class Visual implements IVisual {
    private rootElement: HTMLElement;
    private host: powerbi.extensibility.visual.IVisualHost;
    private settings: VisualSettings;

    private visualContainer: HTMLDivElement;
    private toggleButton: HTMLButtonElement;
    private chatContainer: HTMLDivElement;
    private messagesContainer: HTMLDivElement;
    private messageInput: HTMLInputElement;
    private sendButton: HTMLButtonElement;
    private messages: { role: string; content: string; timestamp?: string }[] = [];
    private isOpen: boolean = false;
    private isFetchingMore: boolean = false;

    constructor(options?: VisualConstructorOptions) {
        if (!options) throw new Error("Visual constructor requires valid options");
        this.host = options.host;
        this.rootElement = options.element;
        this.settings = new VisualSettings();

        this.rootElement.textContent = "";
        this.visualContainer = document.createElement("div");
        this.visualContainer.style.position = "relative";
        this.visualContainer.style.width = "100%";
        this.visualContainer.style.height = "100%";
        this.visualContainer.style.backgroundColor = "#f8f9fa";
        this.visualContainer.style.borderRadius = "8px";
        this.visualContainer.style.overflow = "hidden";
        this.visualContainer.style.fontFamily = "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif";
        this.rootElement.appendChild(this.visualContainer);

        this.toggleButton = document.createElement("button");
        this.toggleButton.className = "toggle-button";
        this.toggleButton.title = "Chat";
        this.toggleButton.textContent = "💬";
        this.toggleButton.style.position = "absolute";
        this.toggleButton.style.right = "10px";
        this.toggleButton.style.bottom = "10px";
        this.toggleButton.style.width = "50px";
        this.toggleButton.style.height = "50px";
        this.toggleButton.style.borderRadius = "50%";
        this.toggleButton.style.backgroundColor = "#0078d4";
        this.toggleButton.style.color = "white";
        this.toggleButton.style.display = "flex";
        this.toggleButton.style.alignItems = "center";
        this.toggleButton.style.justifyContent = "center";
        this.toggleButton.style.cursor = "pointer";
        this.toggleButton.style.fontSize = "20px";
        this.toggleButton.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.15)";
        this.toggleButton.style.transition = "all 0.3s ease";
        this.toggleButton.style.zIndex = "1000";
        this.toggleButton.style.border = "none";
        this.toggleButton.addEventListener("click", () => this.toggleChat());
        this.visualContainer.appendChild(this.toggleButton);

        this.chatContainer = document.createElement("div");
        this.chatContainer.className = "chat-container";
        this.chatContainer.style.display = "none";
        this.chatContainer.style.position = "absolute";
        this.chatContainer.style.top = "0";
        this.chatContainer.style.left = "0";
        this.chatContainer.style.right = "0";
        this.chatContainer.style.bottom = "0";
        this.chatContainer.style.zIndex = "999";
        this.chatContainer.style.backgroundColor = "#ffffff";
        this.chatContainer.style.borderRadius = "8px";
        this.chatContainer.style.overflow = "hidden";
        this.chatContainer.style.boxShadow = "0 8px 32px rgba(0, 0, 0, 0.15)";
        this.chatContainer.style.border = "1px solid #e1e5e9";
        this.chatContainer.style.flexDirection = "column";
        this.visualContainer.appendChild(this.chatContainer);

        const header = document.createElement("div");
        header.className = "chat-header";
        header.style.display = "flex";
        header.style.justifyContent = "space-between";
        header.style.alignItems = "center";
        header.style.padding = "16px 20px";
        header.style.backgroundColor = "#0078d4";
        header.style.color = "white";
        header.style.fontWeight = "600";
        header.style.fontSize = "16px";
        header.style.borderBottom = "1px solid #e9ecef";
        
        const title = document.createElement("div");
        title.className = "chat-title";
        title.textContent = "AI Data Assistant";
        title.style.fontSize = "18px";
        title.style.fontWeight = "600";
        
        const headerIcons = document.createElement("div");
        headerIcons.style.display = "flex";
        headerIcons.style.gap = "12px";
        headerIcons.style.alignItems = "center";
        
        const clearButton = document.createElement("button");
        clearButton.textContent = "🗑️";
        clearButton.style.background = "none";
        clearButton.style.border = "none";
        clearButton.style.color = "white";
        clearButton.style.fontSize = "16px";
        clearButton.style.cursor = "pointer";
        clearButton.style.padding = "4px";
        clearButton.title = "Clear chat";
        clearButton.addEventListener("click", () => this.clearChat());
        
        const closeButton = document.createElement("button");
        closeButton.textContent = "✕";
        closeButton.style.background = "none";
        closeButton.style.border = "none";
        closeButton.style.color = "white";
        closeButton.style.fontSize = "18px";
        closeButton.style.cursor = "pointer";
        closeButton.style.padding = "4px";
        closeButton.style.fontWeight = "bold";
        closeButton.title = "Close";
        closeButton.addEventListener("click", () => this.toggleChat(false));
        
        headerIcons.appendChild(clearButton);
        headerIcons.appendChild(closeButton);
        header.appendChild(title);
        header.appendChild(headerIcons);
        this.chatContainer.appendChild(header);

        this.messagesContainer = document.createElement("div");
        this.messagesContainer.className = "messages-container";
        this.messagesContainer.style.flex = "1";
        this.messagesContainer.style.overflowY = "auto";
        this.messagesContainer.style.padding = "20px";
        this.messagesContainer.style.backgroundColor = "#f8f9fa";
        this.messagesContainer.style.display = "flex";
        this.messagesContainer.style.flexDirection = "column";
        this.messagesContainer.style.gap = "16px";
        this.chatContainer.appendChild(this.messagesContainer);

        const inputContainer = document.createElement("div");
        inputContainer.className = "input-container";
        inputContainer.style.display = "flex";
        inputContainer.style.padding = "16px 20px";
        inputContainer.style.backgroundColor = "white";
        inputContainer.style.borderTop = "1px solid #e9ecef";
        inputContainer.style.gap = "12px";
        inputContainer.style.alignItems = "center";
        
        this.messageInput = document.createElement("input");
        this.messageInput.className = "message-input";
        this.messageInput.placeholder = "Ask a question about your data...";
        this.messageInput.style.flex = "1";
        this.messageInput.style.padding = "12px 16px";
        this.messageInput.style.border = "1px solid #dee2e6";
        this.messageInput.style.borderRadius = "20px";
        this.messageInput.style.fontSize = "14px";
        this.messageInput.style.outline = "none";
        this.messageInput.style.backgroundColor = "white";
        this.messageInput.addEventListener("keypress", (e) => e.key === "Enter" && this.sendMessage());
        
        this.sendButton = document.createElement("button");
        this.sendButton.className = "send-button";
        this.sendButton.textContent = "Send";
        this.sendButton.style.padding = "12px 24px";
        this.sendButton.style.backgroundColor = "#0078d4";
        this.sendButton.style.color = "white";
        this.sendButton.style.border = "none";
        this.sendButton.style.borderRadius = "20px";
        this.sendButton.style.fontSize = "14px";
        this.sendButton.style.fontWeight = "600";
        this.sendButton.style.cursor = "pointer";
        this.sendButton.style.transition = "background-color 0.2s";
        this.sendButton.addEventListener("click", () => this.sendMessage());
        
        inputContainer.appendChild(this.messageInput);
        inputContainer.appendChild(this.sendButton);
        this.chatContainer.appendChild(inputContainer);

        this.addMessage("assistant", "Hello! I'm your AI Data Assistant. I can help you analyze your Power BI data. Ask me anything about your data!");
    }

    public update(options: VisualUpdateOptions): void {
        const dataView = options.dataViews && options.dataViews[0];
        const objects = dataView?.metadata?.objects || {};
        console.log('Raw objects from Power BI:', objects);
        console.log('DataView received:', dataView);

        this.settings.dataView = dataView;
        this.settings = VisualSettings.parse(objects, dataView);
        console.log('Parsed settings:', this.settings);

        this.enforceSettingsLimits();

        const primary = (this.settings.styleSettings.primaryColor as any)?.solid?.color || "#0078d4";
        const background = (this.settings.styleSettings.backgroundColor as any)?.solid?.color || "#ffffff";
        this.visualContainer.style.setProperty("--primary-color", primary);
        this.visualContainer.style.setProperty("--background-color", background);

        this.toggleButton.style.backgroundColor = primary;

        const header = this.chatContainer.querySelector('.chat-header') as HTMLElement;
        if (header) {
            header.style.backgroundColor = primary;
            const title = header.querySelector('.chat-title') as HTMLElement;
            if (title) title.textContent = this.settings.styleSettings.chatTitle || "AI Data Assistant";
        }

        this.chatContainer.style.backgroundColor = background;
        if (this.sendButton) this.sendButton.style.backgroundColor = primary;
        if (this.messagesContainer) this.messagesContainer.style.backgroundColor = background;

        const startCollapsed = this.settings.styleSettings.isCollapsed !== false;
        if (!this.isOpen && !startCollapsed) this.toggleChat(true);
        else if (this.isOpen && startCollapsed) this.toggleChat(false);

        const buttonSize = Math.max(36, Number(this.settings.styleSettings.buttonSize) || 50);
        this.toggleButton.style.width = `${buttonSize}px`;
        this.toggleButton.style.height = `${buttonSize}px`;
        this.toggleButton.style.fontSize = `${Math.round(buttonSize * 0.4)}px`;

        const iconText = (this.settings.styleSettings.buttonIcon || "").trim();
        this.toggleButton.textContent = iconText || "💬";

        this.updateUI();

        this.forceSettingsRefresh();

        // Fetch more data if available and not already fetching
        if (dataView?.metadata?.segment && !this.isFetchingMore) {
            this.isFetchingMore = true;
            const accepted = this.host.fetchMoreData(true); // Aggregate segments mode
            if (!accepted) this.isFetchingMore = false; // Handle rejection (e.g., 100 MB limit)
        }
    }

    private forceSettingsRefresh(): void {
        if (this.host && this.host.persistProperties) {
            try {
                const instances = this.enumerateObjectInstances({ objectName: "chatSettings" });
                if (instances && 'instances' in instances && instances.instances.length > 0) {
                    const chatInstance = instances.instances[0];
                    const toPersist: VisualObjectInstancesToPersist = {
                        replace: [{ objectName: "chatSettings", selector: {}, properties: chatInstance.properties }]
                    };
                    this.host.persistProperties(toPersist);
                }
            } catch (error) {
                console.error('Error forcing settings refresh:', error);
            }
        }
    }

    private toggleChat(force?: boolean): void {
        const open = typeof force === "boolean" ? force : !this.isOpen;
        this.isOpen = open;
        this.chatContainer.style.display = open ? "flex" : "none";
        this.toggleButton.style.display = open ? "none" : "flex";
    }

    private updateUI(): void {
        if (this.sendButton && this.messageInput) {
            const hasApiKey = this.settings.apiSettings?.apiKey && this.settings.apiSettings.apiKey.trim() !== "";
            const hasEndpoint = this.settings.apiSettings?.apiEndpoint && this.settings.apiSettings.apiEndpoint.trim() !== "";
            const isValid = hasApiKey && hasEndpoint;
            this.sendButton.disabled = !isValid;
            if (!isValid) {
                this.sendButton.style.backgroundColor = "#6c757d";
                this.messageInput.placeholder = "Please configure API key and endpoint in format pane...";
            } else {
                const primary = (this.settings.styleSettings.primaryColor as any)?.solid?.color || "#0078d4";
                this.sendButton.style.backgroundColor = primary;
                this.messageInput.placeholder = "Ask a question about your data...";
            }
        }
        if (this.settings.chatSettings) {
            if (typeof this.settings.chatSettings.temperature === 'number') {
                const clampedTemp = Math.round(Math.max(0, Math.min(1, this.settings.chatSettings.temperature)) * 10) / 10;
                if (clampedTemp !== this.settings.chatSettings.temperature) this.settings.chatSettings.temperature = clampedTemp;
            }
            if (typeof this.settings.chatSettings.maxTokens === 'number') {
                const clampedTokens = Math.round(Math.max(10, Math.min(5000, this.settings.chatSettings.maxTokens)) / 10) * 10;
                if (clampedTokens !== this.settings.chatSettings.maxTokens) this.settings.chatSettings.maxTokens = clampedTokens;
            }
        }
    }

    private clearChat(): void {
        this.messagesContainer.textContent = "";
        this.messages = [];
        this.addMessage("assistant", "Chat cleared! How can I help you with your data today?");
    }

    private async sendMessage(): Promise<void> {
        const userMessage = this.messageInput.value.trim();
        if (!userMessage || !this.settings.apiSettings?.apiKey || !this.settings.apiSettings?.apiEndpoint) return;

        this.addMessage("user", userMessage);
        this.messageInput.value = "";
        this.sendButton.disabled = true;

        try {
            const dataContext = this.getDataContext();
            console.log('Full data context being sent to LLM:', dataContext);

            const prompt = `You are a helpful AI assistant for Power BI data analysis. Given the user query: "${userMessage}" and the detailed data context: "${dataContext}", provide a concise, accurate, and solid answer based solely on the data provided. Do not suggest DAX queries, external actions, or assumptions beyond the data context.`;
            
            const response = await fetch(this.settings.apiSettings.apiEndpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${this.settings.apiSettings.apiKey}`,
                    "api-version": "2024-02-15-preview"
                },
                body: JSON.stringify({
                    model: "gpt-4o",
                    messages: [
                        { role: "system", content: this.settings.apiSettings.systemPrompt },
                        { role: "user", content: prompt }
                    ],
                    max_tokens: Math.max(10, Math.min(5000, this.settings.chatSettings.maxTokens)),
                    temperature: Math.max(0, Math.min(1, this.settings.chatSettings.temperature))
                })
            });

            if (!response.ok) throw new Error(`API error: ${await response.text()}`);

            const data = await response.json();
            const content = data.choices[0].message.content;

            this.messages.push({ role: "assistant", content });
            this.addMessage("assistant", content);
        } catch (error: unknown) {
            const errorMsg = error instanceof Error ? error.message : String(error);
            console.error('Send message error:', errorMsg);
            this.addMessage("assistant", `Error: ${errorMsg}`);
        } finally {
            this.sendButton.disabled = false;
        }
    }

    private addMessage(role: string, content: string): void {
        const messageDiv = document.createElement("div");
        messageDiv.className = `message ${role}-message`;
        messageDiv.style.display = "flex";
        messageDiv.style.flexDirection = "column";
        messageDiv.style.alignItems = role === "user" ? "flex-end" : "flex-start";
        messageDiv.style.marginBottom = "16px";
        messageDiv.style.maxWidth = "100%";

        const messageBubble = document.createElement("div");
        messageBubble.style.maxWidth = "70%";
        messageBubble.style.padding = "12px 16px";
        messageBubble.style.borderRadius = role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px";
        if (role === "user") {
            const primary = (this.settings?.styleSettings?.primaryColor as any)?.solid?.color || "#0078d4";
            messageBubble.style.backgroundColor = primary;
            messageBubble.style.color = "#ffffff";
        } else {
            messageBubble.style.backgroundColor = "#ffffff";
            messageBubble.style.color = "#333333";
            messageBubble.style.border = "1px solid #e9ecef";
        }
        messageBubble.style.fontSize = "14px";
        messageBubble.style.lineHeight = "1.4";
        messageBubble.style.boxShadow = "0 1px 3px rgba(0,0,0,0.1)";
        messageBubble.style.wordWrap = "break-word";
        messageBubble.textContent = content;

        const timestamp = document.createElement("div");
        timestamp.style.fontSize = "11px";
        timestamp.style.color = "#6c757d";
        timestamp.style.marginTop = "4px";
        timestamp.style.textAlign = role === "user" ? "right" : "left";
        timestamp.textContent = this.getCurrentTime();

        messageDiv.appendChild(messageBubble);
        messageDiv.appendChild(timestamp);
        this.messagesContainer.appendChild(messageDiv);
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }

    private getCurrentTime(): string {
        const now = new Date();
        return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    }

    private getDataContext(): string {
        if (!this.settings || !this.settings.dataView) return "No data available - please add data fields to the visual.";
    
        try {
            const dataView = this.settings.dataView;
            let context = "📊 Full Data Profile (up to 1,048,576 rows, limited to 30,000 per update):\n";
    
            // Detailed debugging log
            console.log('DataView structure:', {
                categorical: !!dataView.categorical,
                categoriesCount: dataView.categorical?.categories?.length || 0,
                valuesCount: dataView.categorical?.values?.length || 0,
                tableRows: dataView.table?.rows?.length || 0,
                tableColumns: dataView.table?.columns?.length || 0,
                metadataColumns: dataView.metadata?.columns?.length || 0
            });
    
            // Prefer table data for comprehensive column access
            if (dataView.table && dataView.table.rows && dataView.table.columns) {
                const columns = dataView.table.columns;
                const rows = dataView.table.rows;
                context += "\n📋 Column-by-Column Summary (Table Data):\n";
                columns.forEach((column, idx) => {
                    if (column && column.displayName) {
                        const name = column.displayName;
                        const vals = rows.map(row => row[idx]).filter(v => v != null); // Extract values for this column
                        const totalRows = vals.length;
                        context += `\n[Column] ${name}\n- Total Rows: ${totalRows}\n`;
    
                        if (vals.length > 0) {
                            // Handle numeric data
                            const numericVals = vals.filter(v => typeof v === 'number') as number[];
                            if (numericVals.length > 0) {
                                const min = Math.min(...numericVals);
                                const max = Math.max(...numericVals);
                                const sum = numericVals.reduce((a, b) => a + b, 0);
                                const avg = sum / numericVals.length;
                                context += `- Min: ${min}\n- Max: ${max}\n- Average: ${avg.toFixed(2)}\n- Sum: ${sum.toFixed(2)}\n`;
                            }
    
                            // Handle text data
                            const textVals = vals.filter(v => typeof v === 'string') as string[];
                            if (textVals.length > 0) {
                                const uniqueVals = [...new Set(textVals)].slice(0, 100); // Limit to 100 unique values
                                context += `- Distinct Values: ${uniqueVals.length} (Sample: ${uniqueVals.join(', ')})\n`;
                            }
    
                            // Most frequent value
                            const mostCommon = this.getMostFrequent(vals);
                            context += `- Most Frequent: ${mostCommon.value ?? 'N/A'} (${mostCommon.count} times)\n`;
                        } else {
                            context += "- No valid data found in this column.\n";
                        }
                    }
                });
    
                context += "\n📋 Sample Data (first 25 rows):\n";
                rows.slice(0, 25).forEach((row, idx) => { // Increased from 15 to 25
                    context += `Row ${idx + 1}: `;
                    row.forEach((cell, colIdx) => {
                        if (columns[colIdx]) context += `${columns[colIdx].displayName}: ${cell ?? 'N/A'}, `;
                    });
                    context += "\n";
                });
            } else if (dataView.categorical) {
                // Fallback to categorical data if table data is unavailable
                const allColumns = [
                    ...(dataView.categorical.categories || []),
                    ...(dataView.categorical.values || [])
                ];
                context += "\n📋 Column-by-Column Summary (Categorical Data):\n";
                allColumns.forEach((column, idx) => {
                    if (column.source && column.source.displayName) {
                        const name = column.source.displayName;
                        const vals = column.values || [];
                        const totalRows = vals.length;
                        context += `\n[Column] ${name}\n- Total Rows: ${totalRows}\n`;
    
                        if (vals.length > 0) {
                            // Handle numeric data
                            const numericVals = vals.filter(v => v != null && typeof v === 'number') as number[];
                            if (numericVals.length > 0) {
                                const min = Math.min(...numericVals);
                                const max = Math.max(...numericVals);
                                const sum = numericVals.reduce((a, b) => a + b, 0);
                                const avg = sum / numericVals.length;
                                context += `- Min: ${min}\n- Max: ${max}\n- Average: ${avg.toFixed(2)}\n- Sum: ${sum.toFixed(2)}\n`;
                            }
    
                            // Handle text data
                            const textVals = vals.filter(v => v != null && typeof v === 'string') as string[];
                            if (textVals.length > 0) {
                                const uniqueVals = [...new Set(textVals)].slice(0, 100); // Limit to 100 unique values
                                context += `- Distinct Values: ${uniqueVals.length} (Sample: ${uniqueVals.join(', ')})\n`;
                            }
    
                            // Most frequent value
                            const mostCommon = this.getMostFrequent(vals);
                            context += `- Most Frequent: ${mostCommon.value ?? 'N/A'} (${mostCommon.count} times)\n`;
                        } else {
                            context += "- No valid data found in this column.\n";
                        }
                    }
                });
    
                // Relational insights (if applicable)
                const categories = dataView.categorical.categories || [];
                const values = dataView.categorical.values || [];
                if (categories.length > 0 && values.length > 0) {
                    context += "\n📈 Relational Insights:\n";
                    categories.forEach((category, catIdx) => {
                        const catVals = category.values || [];
                        values.forEach((value, valIdx) => {
                            const measureVals = value.values || [];
                            if (catVals.length === measureVals.length && measureVals.some(v => typeof v === 'number')) {
                                const grouped = this.groupByCategory(catVals, measureVals as number[]);
                                for (const [catVal, measures] of Object.entries(grouped)) {
                                    const sum = measures.reduce((a, b) => a + (b || 0), 0);
                                    context += `- ${category.source.displayName}: ${catVal} -> ${value.source.displayName} Total: ${sum.toFixed(2)}\n`;
                                }
                            }
                        });
                    });
                }
            } else {
                context += "\n📋 No categorical or table data detected.\n";
            }
    
            return context || "Data loaded but no structure detected.";
        }
        catch (error) {
            console.error('Error getting data context:', error);
            return "Error getting data context.";
        }
    }

    private getMostFrequent(arr: any[]): { value: string | null, count: number } {
        const freq: Record<string, number> = {};
        arr.forEach(v => { if (v != null) freq[v.toString()] = (freq[v.toString()] || 0) + 1; });
        let maxCount = 0, mostFreqVal: string | null = null;
        for (const [val, count] of Object.entries(freq)) if (count > maxCount) { maxCount = count; mostFreqVal = val; }
        return { value: mostFreqVal, count: maxCount };
    }

    private groupByCategory(categories: any[], measures: any[]): Record<string, number[]> {
        const grouped: Record<string, number[]> = {};
        categories.forEach((cat, idx) => {
            const catStr = cat?.toString() || 'Unknown';
            grouped[catStr] = grouped[catStr] || [];
            if (idx < measures.length && typeof measures[idx] === 'number') grouped[catStr].push(measures[idx]);
        });
        return grouped;
    }

    public enumerateObjectInstances(options: EnumerateVisualObjectInstancesOptions): VisualObjectInstanceEnumeration {
        const instances: powerbi.VisualObjectInstance[] = [];
        const s = this.settings || new VisualSettings();

        switch (options.objectName) {
            case "apiSettings":
                instances.push({ objectName: "apiSettings", properties: { apiKey: s.apiSettings.apiKey, apiEndpoint: s.apiSettings.apiEndpoint, systemPrompt: s.apiSettings.systemPrompt }, selector: {} });
                break;
            case "chatSettings":
                let correctedTemperature = typeof s.chatSettings.temperature === 'number' ? Math.round(Math.max(0, Math.min(1, s.chatSettings.temperature)) * 10) / 10 : 0.7;
                let correctedMaxTokens = typeof s.chatSettings.maxTokens === 'number' ? Math.round(Math.max(10, Math.min(5000, s.chatSettings.maxTokens)) / 10) * 10 : 1000;
                s.chatSettings.temperature = correctedTemperature;
                s.chatSettings.maxTokens = correctedMaxTokens;
                instances.push({ objectName: "chatSettings", properties: { maxTokens: correctedMaxTokens, temperature: correctedTemperature }, selector: {} });
                break;
            case "styleSettings":
                instances.push({ objectName: "styleSettings", properties: { primaryColor: s.styleSettings.primaryColor, backgroundColor: s.styleSettings.backgroundColor, buttonSize: s.styleSettings.buttonSize, buttonIcon: s.styleSettings.buttonIcon, isCollapsed: s.styleSettings.isCollapsed, chatTitle: s.styleSettings.chatTitle }, selector: {} });
                break;
            case "dataReductionCustomization":
                instances.push({ objectName: "dataReductionCustomization", properties: { rowCount: s.dataReductionCustomization.rowCount, columnCount: s.dataReductionCustomization.columnCount }, selector: {} });
                break;
        }
        return instances;
    }

    private enforceSettingsLimits(): void {
        if (this.settings.chatSettings) {
            let changed = false;
            if (typeof this.settings.chatSettings.temperature === 'number') {
                const clampedTemp = Math.round(Math.max(0, Math.min(1, this.settings.chatSettings.temperature)) * 10) / 10;
                if (clampedTemp !== this.settings.chatSettings.temperature) { this.settings.chatSettings.temperature = clampedTemp; changed = true; }
            }
            if (typeof this.settings.chatSettings.maxTokens === 'number') {
                const clampedTokens = Math.round(Math.max(10, Math.min(5000, this.settings.chatSettings.maxTokens)) / 10) * 10;
                if (clampedTokens !== this.settings.chatSettings.maxTokens) { this.settings.chatSettings.maxTokens = clampedTokens; changed = true; }
            }
            if (changed) this.forcePowerBISettingsUpdate();
        }
    }

    private forcePowerBISettingsUpdate(): void {
        if (this.host && this.host.persistProperties) {
            try {
                const correctedSettings: VisualObjectInstancesToPersist = {
                    replace: [{ objectName: "chatSettings", selector: {}, properties: { maxTokens: this.settings.chatSettings.maxTokens, temperature: this.settings.chatSettings.temperature } }]
                };
                this.host.persistProperties(correctedSettings);
            } catch (error) {
                console.error('Error forcing Power BI settings update:', error);
            }
        }
    }
}