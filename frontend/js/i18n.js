/**
 * i18n国际化支持
 * 为Lea Fitness项目提供中英文双语支持
 */

class I18n {
    constructor() {
        this.languages = {
            'zh': '中文',
            'en': 'English'
        };
        this.currentLang = 'zh'; // 默认语言
        this.translations = {};
        this.init();
    }

    /**
     * 初始化i18n系统
     */
    async init() {
        // 从localStorage读取保存的语言设置
        const savedLang = localStorage.getItem('lea_fitness_lang');
        if (savedLang && this.languages[savedLang]) {
            this.currentLang = savedLang;
        }

        // 加载语言文件
        await this.loadTranslations();
        
        // 应用翻译
        this.applyTranslations();
        
        // 更新语言切换按钮状态
        this.updateLanguageSwitcher();
    }

    /**
     * 加载翻译文件
     */
    async loadTranslations() {
        try {
            const response = await fetch(`/i18n/${this.currentLang}.json`);
            if (!response.ok) {
                throw new Error(`无法加载语言文件: ${this.currentLang}.json`);
            }
            this.translations = await response.json();
            console.log(`[I18N] 已加载 ${this.currentLang} 语言文件`);
        } catch (error) {
            console.error('[I18N] 加载翻译文件失败:', error);
            // 使用空对象作为fallback
            this.translations = {};
        }
    }

    /**
     * 切换语言
     */
    async switchLanguage(lang) {
        if (!this.languages[lang]) {
            console.error(`[I18N] 不支持的语言: ${lang}`);
            return;
        }

        this.currentLang = lang;
        localStorage.setItem('lea_fitness_lang', lang);
        
        // 重新加载翻译并应用
        await this.loadTranslations();
        this.applyTranslations();
        this.updateLanguageSwitcher();
        
        // 语言切换后重新设置日期按钮文本
        if (typeof setupDateButtons === 'function') {
            setupDateButtons();
        }
        
        console.log(`[I18N] 已切换至 ${this.languages[lang]}`);
    }

    /**
     * 应用翻译到页面
     */
    applyTranslations() {
        // 翻译所有带有 data-i18n 属性的元素
        document.querySelectorAll('[data-i18n]').forEach(element => {
            const key = element.getAttribute('data-i18n');
            const translation = this.getTranslation(key);
            if (translation !== null) {
                if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
                    element.placeholder = translation;
                } else {
                    element.textContent = translation;
                }
            }
        });

        // 翻译所有带有 data-i18n-title 属性的元素
        document.querySelectorAll('[data-i18n-title]').forEach(element => {
            const key = element.getAttribute('data-i18n-title');
            const translation = this.getTranslation(key);
            if (translation !== null) {
                element.title = translation;
            }
        });

        // 翻译所有带有 data-i18n-html 属性的元素
        document.querySelectorAll('[data-i18n-html]').forEach(element => {
            const key = element.getAttribute('data-i18n-html');
            const translation = this.getTranslation(key);
            if (translation !== null) {
                element.innerHTML = translation;
            }
        });
    }

    /**
     * 获取翻译文本
     */
    getTranslation(key) {
        if (!key) return null;
        
        // 支持嵌套键，如 "nav.home"
        const keys = key.split('.');
        let value = this.translations;
        
        for (const k of keys) {
            if (value && typeof value === 'object' && k in value) {
                value = value[k];
            } else {
                console.warn(`[I18N] 未找到翻译键: ${key}`);
                return null;
            }
        }
        
        return value;
    }

    /**
     * 更新语言切换按钮状态
     */
    updateLanguageSwitcher() {
        // 更新所有语言切换按钮的显示
        document.querySelectorAll('[data-language-switcher]').forEach(button => {
            const lang = button.getAttribute('data-language-switcher');
            if (lang === this.currentLang) {
                button.classList.add('active', 'bg-blue-600', 'text-white');
                button.classList.remove('bg-gray-200', 'text-gray-700');
            } else {
                button.classList.remove('active', 'bg-blue-600', 'text-white');
                button.classList.add('bg-gray-200', 'text-gray-700');
            }
        });
    }

    /**
     * 获取当前语言
     */
    getCurrentLanguage() {
        return this.currentLang;
    }

    /**
     * 获取可用语言列表
     */
    getAvailableLanguages() {
        return Object.keys(this.languages);
    }

    /**
     * 获取语言显示名称
     */
    getLanguageDisplayName(lang) {
        return this.languages[lang] || lang;
    }
}

// 创建全局i18n实例
const i18n = new I18n();

// 添加语言切换按钮样式更新
i18n.updateLanguageSwitcher = function() {
    document.querySelectorAll('.lang-btn').forEach(btn => {
        if (btn.dataset.lang === this.currentLang) {
            btn.classList.remove('bg-gray-200', 'text-gray-700', 'hover:bg-gray-300');
            btn.classList.add('bg-blue-600', 'text-white');
        } else {
            btn.classList.remove('bg-blue-600', 'text-white');
            btn.classList.add('bg-gray-200', 'text-gray-700', 'hover:bg-gray-300');
        }
    });
};