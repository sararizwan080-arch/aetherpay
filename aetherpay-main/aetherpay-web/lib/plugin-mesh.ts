export interface PluginModule {
    id: string;
    name: string;
    type: "RISK" | "TAX" | "REWARD";
    execute: (payload: any) => Promise<any>;
}

export class PluginMesh {
    private static plugins: Map<string, PluginModule> = new Map();

    /**
     * Registers a new module into the Sovereign Mesh.
     */
    static register(plugin: PluginModule) {
        console.log(`PluginMesh: Installing module [${plugin.name}] (${plugin.type})`);
        this.plugins.set(plugin.id, plugin);
    }

    /**
     * Executes all registered plugins of a specific type.
     */
    static async runTypedPipeline(type: "RISK" | "TAX" | "REWARD", payload: any) {
        const results: any[] = [];
        const activePlugins = Array.from(this.plugins.values()).filter(p => p.type === type);

        for (const plugin of activePlugins) {
            try {
                const result = await plugin.execute(payload);
                results.push({ id: plugin.id, result });
            } catch (err: any) {
                console.error(`PluginMesh: execution failed for ${plugin.id}`, err.message);
            }
        }

        return results;
    }

    static getAvailablePlugins() {
        return Array.from(this.plugins.values());
    }
}

// Session 18: Seed with an example plugin
PluginMesh.register({
    id: "aetherpay-velocity-ext",
    name: "Enhanced Velocity Core",
    type: "RISK",
    execute: async (p) => ({ status: "CLEARED", score: 0.1, provider: "Internal" })
});
