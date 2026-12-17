import type { AiClientsDict } from './types';

// Arabic copy for the AI client pages (/ar/chatgpt, /ar/claude-code, /ar/cue and the rest). Same structure and the
// same facts as aiClients.en.ts; each method's `steps` has one line per step in
// lib/aiClients.ts. Menu and setting names stay in English, as the clients show them.
export const aiClientsAr: AiClientsDict = {
  page: {
    eyebrow: '{name} + tidlly',
    start: 'ابدأ مجانًا',
    stepsLink: 'اعرض خطوات الربط',
    smallPrint:
      'tidlly أداة لجدولة منشورات الشبكات الاجتماعية على فيسبوك وإنستغرام ولينكدإن وثريدز ويوتيوب. يعمل {name} معها عبر خادم MCP الخاص بـ tidlly، بالأدوات نفسها التي يستخدمها الوكيل داخل التطبيق. راجِع بنفسك ما يجدوله قبل نشره. {updated}',
    smallPrintLink: 'كل أدوات الذكاء الاصطناعي التي تعمل مع tidlly',
    connectTitle: 'إعداد {name} مع tidlly: {n} خطوات',
    connectSub: 'tidlly ليس تطبيقًا في أي متجر للذكاء الاصطناعي، لذلك تضيفه إلى {name} بنفسك كخادم MCP بعيد. يستغرق ذلك دقيقة تقريبًا، ويمكنك إزالته في أي وقت.',
    frameOnline: 'tidlly متصل',
    frameInput: 'اكتب لـ{name}…',
    connectLabel: 'اربط',
    connectTime: 'دقيقة تقريبًا',
    askLabel: 'اطلب',
    askLive: 'متصل',
    askTitle: 'اطلب من {name} بكلمات بسيطة',
    askBody: 'بعدها يلجأ {name} إلى أدوات tidlly كلما احتاجها طلبك. ويحتفظ tidlly بما يجدوله وينشره في موعده، سواء كانت المحادثة مفتوحة أم لا.',
    via: 'أُرسل عبر tidlly',
    alsoTry: 'طلبات أخرى',
    docs: 'توثيق {name} الرسمي لهذه الخطوات:',
    otherMethod: 'بمفتاح برمجي بدلًا من ذلك',
    orbitTitle: 'اربط مرة واحدة، وتصل إلى كل قنواتك',
    orbitSub: 'حساباتك على فيسبوك وإنستغرام ولينكدإن وثريدز ويوتيوب موجودة في tidlly. يستخدم {name} ما تسمّيه منها، ويرسل tidlly كل منشور في موعده.',
    canTitle: 'أدوات {name} في tidlly',
    canSub: 'الأدوات نفسها التي يستخدمها الوكيل داخل tidlly، على القنوات التي ربطتها.',
    mcpTitle: 'خادم MCP في tidlly باختصار',
    mcpSub: 'MCP، أي بروتوكول سياق النموذج، معيار مفتوح تستخدمه أدوات الذكاء الاصطناعي للاتصال بالتطبيقات الأخرى. يمنح خادم MCP في tidlly {name} مجموعة أدوات لمساحة عملك، فيقرأ قنواتك وتقويمك ويجدول المنشورات دون أن تفتح لوحة التحكم.',
    mcpCardTitle: 'ماذا يحدث حين تطلب',
    mcpCardBody: 'بعد إضافة tidlly يجد {name} أدواته بنفسه، ويختار منها ما يحتاجه الطلب.',
    mcpPoints: [
      'يبحث عن القنوات الموجودة في مساحة عملك',
      'يقرأ قواعد كل قناة وإعداداتها قبل أن يكتب',
      'يحفظ مسودة أو يجدول أو ينشر فورًا: حسب ما طلبت',
      'يراجع تقويمك ليعرف ما هو مخطط بالفعل',
      'تبقى موصِّلات {name} الأخرى تعمل بجانبه',
    ],
    mcpCodeLabel: 'أهم أدوات MCP في tidlly',
    mcpTools: {
      integrationList: 'قنواتك المربوطة',
      groupList: 'عملاؤك، للوكالات',
      integrationSchema: 'قواعد كل قناة وإعداداتها',
      triggerTool: 'بيانات حيّة تحتاجها إعدادات القناة',
      integrationSchedulePostTool: 'مسودة أو جدولة أو نشر منشور',
      postsListTool: 'المنشورات في فترة زمنية',
      postSettingsTool: 'تغيير إعدادات منشور منتظر، لا نصه ولا موعده',
      uploadFromUrlTool: 'جلب صورة أو فيديو من رابط عام',
      generateImageTool: 'إنشاء صورة، من أرصدة الذكاء الاصطناعي',
      generateVideoTool: 'إنشاء فيديو قصير، من أرصدة الذكاء الاصطناعي',
    },
    promptsTitle: 'أمثلة على طلبات لـ{name}',
    promptsSub: 'اكتبها بكلام بسيط وبلغتك، مع القناة واليوم والنبرة. أربعة أمثلة للبداية:',
    channelsTitle: 'القنوات التي يصل إليها {name} عبر tidlly',
    channelsSub: 'فيسبوك وإنستغرام ولينكدإن وثريدز ويوتيوب أولًا، ثم كل شبكة أخرى ينشر عليها tidlly. بمجرد ربط الحساب في tidlly، يستطيع {name} استخدامه.',
    channelsNote: 'الحسابات والصفحات والقنوات كلها تُربط بالطريقة نفسها. ولكل شبكة حدودها وإعداداتها، ويقرؤها {name} قبل أن ينشر.',
    thisPage: 'هذه الصفحة',
    helpTitle: 'التكلفة والأمان والحلول',
    costTitle: 'ما التكلفة',
    costBody: 'ربط {name} لا يكلّف شيئًا إضافيًا. اتصال MCP متاح في كل خطط tidlly، ومنها الخطة المجانية، والخطط المدفوعة تبدأ بسبعة أيام مجانًا. الصور والفيديوهات التي يصنعها الوكيل تستهلك أرصدة الذكاء الاصطناعي في خطتك.',
    costLink: 'قارن الخطط',
    securityTitle: 'حماية مساحة عملك',
    securityBody: 'حين يدعم {name} تسجيل الدخول، يفتح نافذة tidlly، ولا يتم الاتصال حتى توافق، ولا تُشارك أي كلمة مرور. والمفتاح، حين تقبله الأداة، يوضع في ترويسة أو متغيّر بيئة، لا في رابط أبدًا. ألغِ أي تطبيق من الإعدادات، التطبيقات المعتمدة، أو جدّد مفتاحك من الإعدادات، API وMCP.',
    troubleTitle: 'إذا لم يعمل الربط',
    faqTitle: '{name} و tidlly: أسئلتك',
    relatedTitle: 'أدوات ذكاء اصطناعي أخرى لـ tidlly',
    allClients: 'اعرض كل الأدوات',
    relatedLabel: 'صفحات ذات صلة:',
    updated: 'آخر مراجعة للخطوات على توثيق الشركات المطوّرة في {date}.',
    ctaTitle: 'دع {name} يخطط أسبوعك على مواقع التواصل',
    ctaBody: 'ابدأ مجانًا، اربط حساباتك، ثم اربط {name} واطلب.',
    sharedFaq: [
      {
        title: 'هل يوجد تطبيق رسمي لـ tidlly في {name}؟',
        content: 'لا. tidlly غير مُدرج في أي متجر لتطبيقات الذكاء الاصطناعي. تضيفه إلى {name} بنفسك كخادم MCP بعيد بالخطوات في هذه الصفحة، ويستخدم {name} الأدوات نفسها التي يستخدمها الوكيل داخل tidlly.',
      },
      {
        title: 'هل سينشر {name} دون أن يسألني؟',
        content: 'لا يستدعي {name} tidlly إلا عندما تطلب منه، وكثير من الأدوات تطلب تأكيدك قبل كل إجراء. ويستطيع حذف منشور عندما تطلب منه، لكنه لا يستطيع إعادة كتابة نص منشور مجدول. كل منشور يجدوله يظهر في تقويمك، حيث يمكنك تعديله أو حذفه.',
      },
      {
        title: 'هل تُنشر المنشورات إذا أغلقت {name}؟',
        content: 'نعم. حين يجدول {name} منشورًا يحتفظ به tidlly وينشره في موعده، سواء كانت المحادثة مفتوحة أم لا.',
      },
      {
        title: 'هل يرى {name} كلمات مرور حساباتك الاجتماعية؟',
        content: 'لا. حساباتك الاجتماعية مربوطة في tidlly، و{name} يتحدث مع tidlly فقط. لا يرى أبدًا بيانات دخولك إلى فيسبوك أو إنستغرام أو لينكدإن أو غيرها.',
      },
      {
        title: 'كيف أفصل {name}؟',
        content: 'إن كان {name} قد سجّل الدخول، فألغِه في tidlly من الإعدادات، التطبيقات المعتمدة. وإن كان يستخدم مفتاحك البرمجي، فجدّد المفتاح من الإعدادات، API وMCP، فيتوقف القديم فورًا.',
      },
      {
        title: 'ما الخطة التي أحتاجها في tidlly؟',
        content: 'اتصال MCP متاح في كل الخطط، ومنها الخطة المجانية، والخطط المدفوعة تبدأ بسبعة أيام مجانًا. الصور والفيديوهات التي يولّدها الوكيل تستهلك أرصدة الذكاء الاصطناعي في خطتك.',
      },
    ],
  },
  statusPage: {
    eyebrow: '{name} و tidlly',
    start: 'ابدأ مجانًا',
    standLink: 'اعرف الوضع الحالي',
    smallPrintLink: 'كل أدوات الذكاء الاصطناعي التي يذكرها tidlly',
    smallPrint: 'tidlly أداة لجدولة منشورات الشبكات الاجتماعية على فيسبوك وإنستغرام ولينكدإن وثريدز ويوتيوب، ولها خادم MCP لأدوات الذكاء الاصطناعي. هذه الصفحة لا تذكر إلا ما يقوله توثيق {name} الرسمي، كما قرأناه في {date}.',
    tiers: { vague: 'الخطوات غير موثّقة', none: 'لا طريقة موثّقة' },
    standTitle: 'الوضع الحالي',
    standSub: 'ما يقوله توثيق {name} الرسمي عن إضافة tidlly، وما لا يذكره، كما قرأناه في {date}.',
    documentedTitle: 'ما هو موثّق',
    missingTitle: 'ما ليس موثّقًا',
    quotesTitle: 'بنصّ الشركة المطوّرة',
    checked: 'قرأنا توثيق الشركة المطوّرة في {date}.',
    todayTitle: 'ما يمكنك فعله اليوم',
    methodTitle: 'الطريقة الموثّقة',
    siblingTitle: 'أقرب أداة موثّقة: {name}',
    addressTitle: 'عنوان خادم MCP في tidlly',
    addressBody: 'أي أداة توثّق شركتها إضافة خادم MCP بعيد عبر HTTP تستطيع استخدام هذا العنوان وتسجيل الدخول إلى tidlly. وفي صفحة الوكيل الذكي الخطوات العامة.',
    addressLabel: 'MCP server URL',
    addressLink: 'طريقة الربط',
    ctaTitle: 'خطّط أسبوعك على مواقع التواصل في tidlly',
    ctaBody: 'ابدأ مجانًا، واربط حساباتك، وجدول منشوراتك بالوكيل داخل tidlly أو بأداة ذكاء اصطناعي لها طريقة ربط موثّقة.',
  },
  kinds: { assistant: 'مساعدات المحادثة', coding: 'وكلاء البرمجة والمحررات', agent: 'الوكلاء' },
  items: {
    chatgpt: {
      title: 'ChatGPT MCP: جدولة منشوراتك على مواقع التواصل | tidlly',
      description: 'أضف tidlly إلى ChatGPT كخادم MCP مخصّص من Plugins، وسجّل الدخول، واطلب من ChatGPT كتابة منشوراتك وجدولتها. الخطوات والخطط وأمثلة الطلبات.',
      h1: 'جدولة منشورات التواصل الاجتماعي مع ChatGPT',
      bullets: ['خادم MCP مخصّص تضيفه من Plugins في ChatGPT على الويب', 'اكتب منشوراتك وراجعها وجدولها بطلب بسيط', 'توثّقه OpenAI لخطط ChatGPT Business وEnterprise وEdu'],
      blurb: 'خادم MCP مخصّص من Plugins، بتسجيل الدخول',
      methods: {
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'خادم MCP مخصّص في ChatGPT على الويب',
          steps: [
            'في ChatGPT على الويب افتح Plugins (chatgpt.com/plugins).',
            'اضغط زر علامة الجمع (+)، ثم Add custom MCP server.',
            'اكتب اسمًا، مثل tidlly، ووصفًا إن أردت. وتحت Connection أدخل العنوان الظاهر أعلاه في خانة Server URL.',
            'للمصادقة اختر OAuth. يسجّل ChatGPT نفسه لدى tidlly تلقائيًا (التسجيل الديناميكي للعملاء).',
            'راجع تحذير المخاطر واختر I understand and want to continue.',
            'اختر Create as a plugin، ثم راجع الأدوات التي اكتشفها ChatGPT.',
            'ثبّت الإضافة. وفي محادثة جديدة اكتب @ واختر الإضافة، ثم سجّل الدخول إلى tidlly حين يطلب ChatGPT.',
          ],
        },
      },
      connect: {
        title: 'أضف tidlly من Plugins في ChatGPT',
        body: 'من Plugins أضف خادم MCP مخصّصًا بهذا العنوان وبمصادقة OAuth، وأنشئه كإضافة، ثم سجّل الدخول إلى tidlly حين يطلب ChatGPT.',
      },
      demo: {
        lang: 'ar',
        prompt: 'اكتب بوست فيسبوك لصفحة Nile Studio عن ليلة الاستوديو المفتوح يوم 22 وجدوله يوم الحد الساعة 9 الصبح.',
        tools: [
          { tool: 'integrationList', label: 'وجد Nile Studio على فيسبوك' },
          { tool: 'integrationSchedulePostTool', label: 'جدول منشورًا واحدًا' },
        ],
        reply: 'تمام. هيتنشر على Nile Studio يوم الحد الساعة 9:00. افتحه في tidlly لو حابب تعدّل حاجة قبلها.',
        posts: [{ net: 'facebook', name: 'Nile Studio', text: 'ستوديو النيل بيفتح أبوابه يوم 22…', when: 'الأحد 09:00' }],
      },
      ask: {
        prompt: 'إيه المنشورات اللي متجدولة الأسبوع ده؟',
        reply: 'تلات منشورات: الاتنين الساعة 8:30 على إنستغرام، والأربع الساعة 8:30 على صفحتك في لينكدإن، والخميس الساعة 12:00 على يوتيوب. أكتبلك واحد للجمعة؟',
        nets: ['instagram', 'linkedin-page', 'youtube'],
      },
      alsoTry: ['اعرض قنواتي في tidlly', 'احفظ مسودة ليوم الخميس', 'حوّل المقال ده لبوست'],
      compare: {
        title: 'أي خطط ChatGPT تستطيع إضافة tidlly؟',
        sub: 'يذكر مركز مساعدة OpenAI الخطط التي تتاح فيها خوادم MCP المخصّصة، ومن يستطيع إضافتها في مساحة العمل.',
        head: ['خطة ChatGPT', 'خوادم MCP المخصّصة', 'من يضيف tidlly'],
        rows: [
          ['Business', 'نعم، في ChatGPT على الويب', 'مسؤولو مساحة العمل ومالكوها'],
          ['Enterprise وEdu', 'نعم، في ChatGPT على الويب', 'المسؤولون والمالكون، ومن يمنحه المسؤول صلاحية «Create plugins with MCPs» (معطّلة افتراضيًا في Enterprise)'],
          ['Free وGo وPlus وPro', 'لا يذكرها مركز مساعدة OpenAI', 'غير موثّق'],
        ],
        note: 'من مركز مساعدة OpenAI المرتبط أعلاه. الخطط تتغير، فراجعه للقائمة الحالية.',
      },
      prompts: [
        { tag: 'من مقال', nets: ['linkedin-page'], title: 'حوّل مقالًا إلى منشور', text: 'اكتب بوست لينكدإن لصفحة الشركة من المقال ده وجدوله يوم التلات الساعة 9.', lang: 'ar' },
        { tag: 'راجع الأسبوع', nets: ['instagram', 'youtube'], title: 'اعرف ما هو مجدول', text: 'إيه المنشورات اللي متجدولة على إنستغرام ويوتيوب الأسبوع ده؟', lang: 'ar' },
        { tag: 'مسودة أولًا', nets: ['threads'], title: 'احفظ مسودة للمراجعة', text: 'احفظ مسودة على ثريدز عن الموظف الجديد ليوم الخميس، ومتجدولهاش لسه.', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['facebook'], title: 'اكتب بالإنجليزية', text: 'Write a Facebook post about our webinar and schedule it for Sunday at 10:00.', lang: 'en' },
      ],
      versus: {
        title: 'ChatGPT أم Codex أم dot: لأيها هذه الصفحة؟',
        sub: 'الثلاثة من OpenAI. هذه الصفحة عن ChatGPT، مساعد المحادثة.',
        items: [
          { name: 'ChatGPT', body: 'مساعد المحادثة من OpenAI على chatgpt.com. أضف tidlly كخادم MCP مخصّص من Plugins، وسجّل الدخول، واطلب في المحادثة.', href: 'self' },
          { name: 'Codex', body: 'وكيل البرمجة من OpenAI في الطرفية والمحرر. يتصل بـ tidlly كخادم MCP بعيد، بتسجيل الدخول أو بمفتاح برمجي.', href: 'codex' },
          { name: 'OpenAI dots', body: 'وكيل OpenAI الدائم العمل داخل ChatGPT. يستخدم الـdot الإضافات المثبّتة في حسابك، لكن OpenAI لا تذكر هل تشمل إضافات MCP المخصّصة.', href: 'openai-dots' },
        ],
      },
      notes: [
        'يذكر مركز مساعدة OpenAI أن ربط خوادم MCP المخصّصة متاح لخطط ChatGPT Business وEnterprise/Edu، في ChatGPT على الويب. ولا يذكر هل تستطيع حسابات Free وGo وPlus وPro إضافتها.',
        'في Business لا ينشئ إضافة MCP مخصّصة إلا مسؤولو مساحة العمل ومالكوها. وفي Enterprise وEdu يستطيع المسؤول أيضًا منح الأعضاء صلاحية «Create plugins with MCPs».',
        'إضافة الخادم متاحة على الويب فقط. ويطلب ChatGPT افتراضيًا تأكيدك قبل إجراءات الكتابة، مثل الجدولة.',
      ],
      trouble: [
        'لا يظهر خيار Add custom MCP server: قد لا تسمح به خطتك أو دورك في مساحة العمل. توثّقه OpenAI لخطط Business وEnterprise وEdu، على الويب.',
        'tidlly لا يظهر في المحادثة: اكتب @ واختر الإضافة.',
        'الإضافة لا تتصل: تأكد أنك اخترت OAuth واستخدمت العنوان المنتهي بـ‎/mcp-oauth-dynamic. لا يستطيع ChatGPT إرسال مفتاح برمجي.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـChatGPT؟',
          content: 'في ChatGPT على الويب افتح Plugins، واضغط زر علامة الجمع (+) ثم Add custom MCP server. سمّه tidlly، وأدخل ‎{api}/mcp-oauth-dynamic في خانة Server URL، واختر OAuth، ثم اختر Create as a plugin. ثبّت الإضافة، وسجّل الدخول إلى tidlly حين يطلب ChatGPT.',
        },
        {
          title: 'أي خطط ChatGPT تستطيع إضافة tidlly؟',
          content: 'يذكر مركز مساعدة OpenAI أن ربط خوادم MCP المخصّصة متاح لخطط ChatGPT Business وEnterprise/Edu، في ChatGPT على الويب. ولا يذكر هل تستطيع Free وGo وPlus وPro إضافتها، فراجع مركز المساعدة المرتبط أعلاه للقائمة الحالية.',
        },
        {
          title: 'هل أحتاج مفتاحًا برمجيًا مع ChatGPT؟',
          content: 'لا. خيارات ChatGPT هي OAuth أو بلا مصادقة، وتذكر OpenAI أنه لا يستطيع تقديم مفاتيح برمجية مخصّصة. تسجّل الدخول إلى tidlly في نافذة وتوافق.',
        },
        {
          title: 'ما الفرق بين ChatGPT وCodex؟',
          content: 'ChatGPT مساعد المحادثة، وCodex وكيل البرمجة من OpenAI في الطرفية والمحرر. كلاهما يتصل بـ tidlly، ويستطيع Codex أيضًا استخدام مفتاح برمجي.',
        },
      ],
    },
    codex: {
      title: 'Codex MCP: جدولة منشوراتك من Codex | tidlly',
      description: 'أضف tidlly إلى Codex من OpenAI بأمر codex mcp add واحد، بتسجيل الدخول أو بمفتاح برمجي يُقرأ من متغيّر بيئة، وجدول منشورات عمّا تطلقه من الطرفية.',
      h1: 'جدولة منشورات لينكدإن والشبكات الاجتماعية مع Codex',
      bullets: ['أمر codex mcp add واحد يضيف tidlly إلى Codex', 'سجّل الدخول بالأمر codex mcp login، أو سمِّ متغيّر البيئة الذي يحمل مفتاحك', 'الطرفية وإضافة المحرر وCodex في تطبيق ChatGPT لسطح المكتب تتشارك الإعداد نفسه'],
      blurb: 'أمر واحد للطرفية والمحرر وتطبيق سطح المكتب',
      methods: {
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'أضف الخادم ثم سجّل الدخول',
          steps: [
            'شغّل الأمر الظاهر أعلاه في الطرفية. يضيف tidlly كخادم Streamable HTTP.',
            'شغّل codex mcp login tadween وأكمل تسجيل الدخول إلى tidlly في المتصفح. لا يعلن tidlly عن CIMD، فيستخدم Codex التسجيل الديناميكي للعملاء (DCR).',
            'شغّل codex واكتب ‎/mcp لترى خوادم MCP النشطة. إضافة المحرر وCodex في تطبيق ChatGPT لسطح المكتب يتشاركان هذا الإعداد.',
          ],
        },
        key: {
          label: 'مفتاح برمجي',
          how: 'رمز Bearer من متغيّر بيئة',
          steps: [
            'انسخ مفتاحك من صفحة API وMCP في إعدادات tidlly وضعه في متغيّر بيئة، في الطرفية التي تشغّل منها Codex:',
            'أضف الخادم مع ذكر اسم ذلك المتغيّر:',
            'أو أضفه إلى ‎~/.codex/config.toml بدلًا من ذلك:',
            'شغّل codex واكتب ‎/mcp لتتأكد أن الخادم متصل. يرسل Codex المفتاح في Authorization: Bearer.',
          ],
        },
      },
      connect: {
        title: 'أضف tidlly بأمر واحد',
        body: 'شغّل هذا في الطرفية. ثم شغّل codex mcp login tadween وسجّل الدخول إلى tidlly في المتصفح.',
      },
      demo: {
        lang: 'ar',
        prompt: 'لسه عاملين merge لميزة التصدير بالعربي. اكتب بوست لينكدإن عنها لـNile Studio وجدوله الاتنين الساعة 10.',
        tools: [
          { tool: 'integrationList', label: 'وجد Nile Studio على لينكدإن' },
          { tool: 'integrationSchedulePostTool', label: 'جدول منشورًا واحدًا' },
        ],
        reply: 'متجدول الاتنين الساعة 10:00 على Nile Studio.',
        posts: [{ net: 'linkedin-page', name: 'Nile Studio', text: 'دلوقتي تقدر تصدّر كل تقرير بالعربي…', when: 'الاثنين 10:00' }],
      },
      ask: {
        prompt: 'لخّص الـpull request ده في بوست لينكدإن واحفظه مسودة.',
        reply: 'اتحفظ مسودة على صفحتكم في لينكدإن. هتلاقيه في تقويم tidlly تراجعه.',
        nets: ['linkedin-page'],
      },
      alsoTry: ['اعرض قنواتي في tidlly', 'إيه اللي متجدول الأسبوع الجاي؟', 'حوّل ملاحظات الإصدار لبوست'],
      compare: {
        title: 'تسجيل الدخول أم المفتاح البرمجي: أيهما أستخدم؟',
        sub: 'كلاهما يصل إلى أدوات tidlly نفسها. تسجيل الدخول لا يترك مفتاحًا تحفظه، ومع المفتاح يقرؤه Codex من متغيّر تسمّيه.',
        head: ['الطريقة', 'تسجيل الدخول (OAuth)', 'مفتاح برمجي'],
        rows: [
          ['العنوان', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['ما تشغّله', 'codex mcp add مع ‎--url ثم codex mcp login tadween', 'codex mcp add مع ‎--url و‎--bearer-token-env-var، أو كتلة في ‎~/.codex/config.toml'],
          ['أين يُحفظ السر', 'لا مفتاح: توافق على Codex في نافذة tidlly', 'في متغيّر بيئة. يحمل الإعداد اسم المتغيّر لا المفتاح'],
          ['كيف توقفه', 'ألغِ Codex من الإعدادات، التطبيقات المعتمدة', 'جدّد المفتاح من الإعدادات، API وMCP'],
        ],
        note: 'في الحالتين يُحفظ الخادم في ‎~/.codex/config.toml، أو في ‎.codex/config.toml داخل مشروع موثوق، وتستخدمه الطرفية وإضافة المحرر وCodex في تطبيق ChatGPT لسطح المكتب.',
      },
      prompts: [
        { tag: 'من pull request', nets: ['linkedin'], title: 'حوّل pull request إلى منشور', text: 'لخّص الـpull request ده في بوست لينكدإن واحفظه مسودة.', lang: 'ar' },
        { tag: 'ملاحظات الإصدار', nets: ['linkedin-page', 'threads'], title: 'أعلن عن إصدار جديد', text: 'اكتب بوست عن الإصدار من آخر tag لصفحتنا في لينكدإن وبوست قصير على ثريدز، والبوستين يوم التلات الساعة 9.', lang: 'ar' },
        { tag: 'راجع الأسبوع', nets: ['linkedin-page'], title: 'اعرف ما هو مجدول', text: 'إيه اللي متجدول على صفحتنا في لينكدإن الأسبوع الجاي؟', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['linkedin'], title: 'اكتب بالإنجليزية', text: 'Write a LinkedIn post about the feature we just merged and save it as a draft.', lang: 'en' },
      ],
      versus: {
        title: 'Codex أم ChatGPT أم Claude Code؟',
        sub: 'Codex وChatGPT كلاهما من OpenAI. هذه الصفحة عن Codex، وكيل البرمجة.',
        items: [
          { name: 'Codex', body: 'وكيل البرمجة من OpenAI: طرفية Codex CLI وإضافة للمحرر وCodex في تطبيق ChatGPT لسطح المكتب. أمر واحد يضيف tidlly، بتسجيل الدخول أو بمفتاح برمجي.', href: 'self' },
          { name: 'ChatGPT', body: 'مساعد المحادثة من OpenAI على chatgpt.com. أضف tidlly هناك كخادم MCP مخصّص من Plugins وسجّل الدخول. ولا يقرأ إعدادات Codex.', href: 'chatgpt' },
          { name: 'Claude Code', body: 'وكيل البرمجة من Anthropic في الطرفية. أمر claude mcp add واحد يضيف tidlly، ثم تسجّل الدخول من ‎/mcp.', href: 'claude-code' },
        ],
      },
      notes: [
        'يُحفظ الخادم في ‎~/.codex/config.toml، أو في ‎.codex/config.toml داخل مشروع موثوق. وتستخدمه طرفية Codex CLI وإضافة المحرر وCodex في تطبيق ChatGPT لسطح المكتب.',
        'يأخذ bearer_token_env_var اسم المتغيّر لا المفتاح. ويجب أن يكون المتغيّر مضبوطًا في البيئة التي يبدأ منها Codex.',
        'ChatGPT على الويب لا يقرأ إعدادات Codex المحلية، ومهام Codex السحابية تستخدم الإضافات (plugins) بدلًا منها.',
      ],
      trouble: [
        'tadween غير مسجَّل الدخول: شغّل codex mcp login tadween من جديد وأكمل تسجيل الدخول في المتصفح.',
        'مع المفتاح: يجب أن يكون TADWEEN_API_KEY مضبوطًا في البيئة التي يبدأ منها Codex. وتأكد أيضًا أن المفتاح لم يُجدَّد.',
        'لا يرى Codex أي قنوات: اربط حساباتك الاجتماعية في tidlly أولًا، ثم اطلب منه عرض قنواتك.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـCodex؟',
          content: 'شغّل codex mcp add tadween --url ‎{api}/mcp-oauth-dynamic في الطرفية، ثم codex mcp login tadween، وسجّل الدخول إلى tidlly في المتصفح. شغّل codex واكتب ‎/mcp لترى الخادم.',
        },
        {
          title: 'هل أستطيع إضافته من تطبيق ChatGPT لسطح المكتب أو من إضافة المحرر؟',
          content: 'نعم. في تطبيق ChatGPT لسطح المكتب افتح Settings → MCP servers → Add server، واختر Streamable HTTP وأدخل العنوان واحفظ، ثم اضغط Restart ثم Authenticate لتسجّل الدخول. وفي إضافة المحرر افتح قائمة الترس ثم MCP servers، وأعد تشغيل الإضافة بعدها.',
        },
        {
          title: 'لماذا متغيّر بيئة للمفتاح؟',
          content: 'يأخذ bearer_token_env_var والخيار ‎--bearer-token-env-var اسم متغيّر لا المفتاح نفسه، فيبقى المفتاح خارج config.toml. ويرسله Codex في Authorization: Bearer.',
        },
        {
          title: 'هل Codex هو نفسه ChatGPT؟',
          content: 'لا. Codex وكيل البرمجة من OpenAI، وChatGPT مساعد المحادثة. ChatGPT على الويب لا يقرأ إعدادات Codex، فيُعَدّ كلٌّ منهما على حدة. يتصل Codex بتسجيل الدخول أو بمفتاح برمجي، أما ChatGPT فبتسجيل الدخول.',
        },
      ],
    },
    'claude-cowork': {
      title: 'Claude Cowork MCP: جدولة منشوراتك على مواقع التواصل | tidlly',
      description: 'أضف tidlly كموصِّل مخصّص في Claude فيحمّله Cowork عند بدء كل مهمة. حوّل ملاحظاتك إلى مسودات ومنشورات مجدولة. الخطوات والخطط.',
      h1: 'جدولة منشورات التواصل الاجتماعي مع Claude Cowork',
      bullets: ['الموصِّل المخصّص نفسه الذي تضيفه في Claude', 'يحمّله Cowork عند بدء المهمة، على سطح المكتب والويب والجوال', 'تسجيل دخول بـ tidlly، أو مفتاح برمجي'],
      blurb: 'موصِّل Claude المخصّص، في مهام Cowork',
      methods: {
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'موصِّل مخصّص على حسابك في Claude',
          steps: [
            'افتح Customize → Connectors (claude.ai/customize/connectors) على الويب أو في Claude Desktop.',
            'اضغط ‎+ Add ثم Add custom connector.',
            'أدخل عنوان خادم MCP الظاهر أعلاه، ثم اضغط Continue.',
            'راجع الاسم الذي ملأه Claude، مثل tidlly.',
            'تحت Sign-in method اختر OAuth.',
            'في طريقة تعريف Claude بنفسه اختر Automatic registration (DCR)، ويظهر في بعض النوافذ باسم Register automatically.',
            'اضغط Add.',
            'إن ظهر على الموصِّل زر Connect فاضغطه وسجّل الدخول إلى tidlly.',
            'ابدأ مهمة في Cowork. يحمّل Cowork الموصِّلات المفعّلة لحسابك في claude.ai عند بدء الجلسة.',
          ],
        },
        key: {
          label: 'مفتاح برمجي',
          how: 'الموصِّل نفسه، بمفتاحك',
          steps: [
            'افتح Customize → Connectors (claude.ai/customize/connectors) على الويب أو في Claude Desktop.',
            'اضغط ‎+ Add ثم Add custom connector.',
            'أدخل عنوان خادم MCP التالي، ثم اضغط Continue:',
            'راجع الاسم الذي ملأه Claude، مثل tidlly.',
            'تحت Sign-in method اختر API key.',
            'الصق مفتاحك البرمجي من صفحة API وMCP في إعدادات tidlly. وتحت Send as اختر Authorization: Bearer. يضيف Claude كلمة Bearer بنفسه، فأدخل المفتاح وحده:',
            'اضغط Add.',
            'ابدأ مهمة في Cowork. يحمّل Cowork الموصِّلات المفعّلة لحسابك في claude.ai عند بدء الجلسة.',
          ],
        },
      },
      connect: {
        title: 'أضف tidlly مرة واحدة ثم ابدأ مهمة',
        body: 'الصق هذا العنوان في Claude من Customize → Connectors → Add custom connector، واختر OAuth وسجّل الدخول إلى tidlly. يحمّل Cowork الموصِّل عند بدء المهمة.',
      },
      demo: {
        lang: 'ar',
        prompt: 'من ملاحظات الإطلاق اللي في المهمة دي اكتب بوستين لينكدإن لـMaadi Lane Homes واحفظهم مسودات للأسبوع الجاي.',
        tools: [
          { tool: 'integrationList', label: 'وجد Maadi Lane Homes على لينكدإن' },
          { tool: 'integrationSchedulePostTool', label: 'حفظ مسودتين' },
        ],
        reply: 'المسودتين في tidlly ليوم الاتنين والخميس، وكل واحدة فيها الأرقام اللي في ملاحظاتك.',
        posts: [
          { net: 'linkedin-page', name: 'Maadi Lane Homes', text: 'المرحلة التانية مفتوحة للمعاينة…', when: 'مسودة · الاثنين' },
          { net: 'linkedin-page', name: 'Maadi Lane Homes', text: 'أكتر حاجة سألنا عنها المشترين الربع ده…', when: 'مسودة · الخميس' },
        ],
      },
      ask: {
        prompt: 'شوف إيه اللي متجدول الأسبوع الجاي، واكتب بوست لكل يوم مفيهوش حاجة واحفظهم مسودات.',
        reply: 'التلات والخميس مكانش فيهم حاجة، فحفظت مسودة لكل يوم، واحدة على صفحتكم في لينكدإن وواحدة على إنستغرام. هتلاقيهم في تقويم tidlly تراجعهم.',
        nets: ['linkedin-page', 'instagram'],
      },
      alsoTry: ['اعرض قنواتي في tidlly', 'حط منشورات الأسبوع ده في جدول', 'احفظه مسودة بدل الجدولة'],
      compare: {
        title: 'أي خطط Claude تستطيع استخدام tidlly في Cowork؟',
        sub: 'تذكر Anthropic أن Cowork متاح في خطط Pro وMax وUltra وTeam وEnterprise. ومن يضيف الموصِّل يختلف حسب الخطة.',
        head: ['خطة Claude', 'Cowork', 'من يضيف tidlly'],
        rows: [
          ['Free', 'لا', 'تستطيع إضافة الموصِّل في Claude، لكن Cowork ليس ضمن هذه الخطة'],
          ['Pro وMax وUltra', 'نعم', 'أنت، من Customize → Connectors'],
          ['Team', 'نعم', 'المالك أو المالك الأساسي، من Organization settings → Connectors؛ ثم يضغط كل عضو Connect'],
          ['Enterprise', 'نعم', 'المالك أو المالك الأساسي أو دور مخصّص يدير Libraries، من Organization settings → Connectors؛ ثم يضغط كل عضو Connect'],
        ],
        note: 'يصل Claude إلى tidlly من سحابة Anthropic لا من جهازك، لذلك يعمل الموصِّل في Cowork على سطح المكتب والويب والجوال. وثائق Claude المرتبطة أعلاه فيها الخطط الحالية.',
      },
      prompts: [
        { tag: 'من ملاحظات', nets: ['linkedin-page'], title: 'حوّل ملاحظاتك إلى مسودات', text: 'من ملاحظات الإطلاق دي اكتب بوستين لينكدإن لصفحتنا واحفظهم مسودات للأسبوع الجاي.', lang: 'ar' },
        { tag: 'املأ الفراغات', nets: ['instagram', 'facebook'], title: 'املأ الأيام الفارغة', text: 'شوف إيه اللي متجدول الأسبوع الجاي على إنستغرام وفيسبوك، واكتب مسودة بوست لكل يوم مفيهوش حاجة.', lang: 'ar' },
        { tag: 'مراجعة الأسبوع', nets: ['linkedin-page', 'youtube'], title: 'راجع الأسبوع في جدول', text: 'اعرض كل اللي هيتنشر الأسبوع ده في جدول، باليوم والقناة.', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['threads'], title: 'اكتب بالإنجليزية', text: 'From these launch notes, write two Threads posts and save them as drafts for next week.', lang: 'en' },
      ],
      versus: {
        title: 'Cowork أم Claude أم Claude Code؟',
        sub: 'هي ثلاثة منتجات من Anthropic، وكلٌّ منها يتصل بـ tidlly. هذه الصفحة عن Cowork.',
        items: [
          { name: 'Claude Cowork', body: 'مساحة Claude لإنجاز المهام المتعددة الخطوات، على سطح المكتب والويب والجوال. يحمّل الموصِّلات المفعّلة على حسابك في claude.ai عند بدء المهمة.', href: 'self' },
          { name: 'Claude', body: 'مساعد المحادثة على claude.ai وClaude Desktop. الموصِّل المخصّص الذي تضيفه هناك هو الذي يستخدمه Cowork.', href: 'claude' },
          { name: 'Claude Code', body: 'وكيل البرمجة من Anthropic في الطرفية. أمر claude mcp add واحد يضيف tidlly، ثم تسجّل الدخول من ‎/mcp.', href: 'claude-code' },
        ],
      },
      notes: [
        'Cowork متاح في خطط Pro وMax وUltra وTeam وEnterprise، لا في الخطة المجانية.',
        'يصل Claude إلى tidlly من سحابة Anthropic لا من جهازك. الموصِّلات المحلية وحدها تحتاج أن يكون Claude Desktop مفتوحًا، و tidlly موصِّل بعيد.',
        'مع المفتاح البرمجي في خطط Team وEnterprise يتشارك كل من يستخدم الموصِّل المفتاح نفسه وصلاحياته. استخدم تسجيل الدخول إن أردت أن يعمل كل شخص بحسابه في tidlly.',
        'لا يمكن تعديل عنوان الموصِّل المخصّص ولا بيانات اعتماده. لتغييرها احذفه وأضفه من جديد.',
        'في بعض الحسابات تجتمع المحادثة وCowork في مربع رسائل واحد، وفي غيرها تختار Cowork أولًا.',
      ],
      trouble: [
        'لا يرى Cowork tidlly: يحمّل الموصِّلات عند بدء الجلسة، فابدأ مهمة جديدة بعد إضافة الموصِّل.',
        'يظهر على الموصِّل زر Connect: افتح Customize → Connectors، واضغط Connect على tidlly وسجّل الدخول.',
        'لا يرى Cowork أي قنوات: اربط حساباتك الاجتماعية في tidlly أولًا، ثم اطلب منه عرض قنواتك.',
      ],
      faq: [
        {
          title: 'هل أُعِدّ tidlly بشكل منفصل لـCowork؟',
          content: 'لا. يحمّل Cowork الموصِّلات المفعّلة لحسابك في claude.ai عند بدء الجلسة. أضف tidlly مرة واحدة كموصِّل مخصّص في Claude بالخطوات في هذه الصفحة، ثم ابدأ مهمة في Cowork.',
        },
        {
          title: 'أي خطط Claude تشمل Cowork؟',
          content: 'تذكر Anthropic أن Cowork متاح في خطط Pro وMax وUltra وTeam وEnterprise. الموصِّلات المخصّصة متاحة في الخطة المجانية أيضًا، لكن Cowork ليس ضمنها.',
        },
        {
          title: 'هل يجب أن يكون Claude Desktop مفتوحًا؟',
          content: 'ليس مع tidlly. يصل Claude إلى الموصِّل البعيد من سحابة Anthropic، فيعمل في Cowork على سطح المكتب والويب والجوال. الموصِّلات المحلية وحدها تحتاج أن يكون Claude Desktop مفتوحًا.',
        },
        {
          title: 'هل أحتاج مفتاحًا برمجيًا مع Cowork؟',
          content: 'ليس مع تسجيل الدخول. وتقبل الموصِّلات المخصّصة مفتاحًا برمجيًا أيضًا، بالعنوان ‎{api}/mcp وبإرساله في Authorization: Bearer. لكن في خطط Team وEnterprise يتشارك كل من يستخدم الموصِّل المفتاح نفسه، فتسجيل الدخول أفضل هناك.',
        },
      ],
    },
    vscode: {
      title: 'VS Code MCP: جدولة منشوراتك مع Copilot | tidlly',
      description: 'أضف tidlly إلى GitHub Copilot في VS Code من Chat: Open Customizations، بتسجيل الدخول أو بمفتاح برمجي يُقرأ من بيئتك، وجدول منشوراتك من المحرر.',
      h1: 'جدولة منشورات التواصل الاجتماعي من VS Code مع GitHub Copilot',
      bullets: ['أضف tidlly من MCP Servers في Chat: Open Customizations', 'تسجيل دخول بـ tidlly، أو مفتاح برمجي يُقرأ من بيئتك', 'يتشارك Copilot Global الخادم مع Copilot CLI على الجهاز نفسه'],
      blurb: 'خادم HTTP في MCP Servers لدى Copilot',
      methods: {
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'أضف الخادم ثم سجّل الدخول',
          steps: [
            'في VS Code اختر Copilot من قائمة Session Target في جلسة محادثة.',
            'شغّل Chat: Open Customizations من لوحة الأوامر واختر MCP Servers. ثم اختر Add Server (+)‎ في مجموعة User.',
            'اختر HTTP (HTTP or Server-Sent Events) وأدخل عنوان الخادم الظاهر أعلاه.',
            'أدخل معرّفًا فريدًا للخادم، مثل tadween.',
            'اختر Global ثم Copilot Global.',
            'راجع طلب الوثوق بالخادم، ثم أكمل تسجيل الدخول إلى tidlly في المتصفح حين يطلب VS Code. وإن لم يطلب فاستخدم Authenticate من إجراءات الخادم في الجلسة.',
          ],
        },
        key: {
          label: 'مفتاح برمجي',
          how: 'مفتاح يُقرأ من بيئتك',
          steps: [
            'انسخ مفتاحك من صفحة API وMCP في إعدادات tidlly واضبط TADWEEN_API_KEY في بيئة الجهاز الذي يعمل عليه Copilot، ثم أعد تشغيل VS Code:',
            'أضف tidlly إلى إعدادات Copilot الشخصية في ‎~/.copilot/mcp-config.json (أو ‎$COPILOT_HOME/mcp-config.json إن كان COPILOT_HOME مضبوطًا):',
            'شغّل Chat: Open Customizations واختر MCP Servers لتتأكد أن tadween في القائمة، ثم اطلب من Copilot استخدامه.',
          ],
        },
      },
      connect: {
        title: 'أضف tidlly كخادم HTTP',
        body: 'من Chat: Open Customizations → MCP Servers أضف خادم HTTP بهذا العنوان واحفظه في Copilot Global. ثم سجّل الدخول إلى tidlly حين يطلب VS Code.',
      },
      demo: {
        lang: 'ar',
        prompt: 'اكتب مسودة بوست لينكدإن لـQolla عن المكتبة مفتوحة المصدر اللي نزلناها النهارده واحفظها ليوم الحد.',
        tools: [
          { tool: 'integrationList', label: 'وجد Qolla على لينكدإن' },
          { tool: 'integrationSchedulePostTool', label: 'حفظ مسودة واحدة' },
        ],
        reply: 'المسودة في tidlly ليوم الحد. افتحها هناك وضيف صورة قبل ما تجدولها.',
        posts: [{ net: 'linkedin-page', name: 'Qolla', text: 'فتحنا مصدر مكتبة قراءة التواريخ بالعربي…', when: 'مسودة · الأحد' }],
      },
      ask: {
        prompt: 'اكتب بوست لينكدإن عن التغييرات اللي في الـworkspace ده واحفظه مسودة.',
        reply: 'اتحفظ مسودة على صفحتكم في لينكدإن. هتلاقيه في تقويم tidlly تراجعه.',
        nets: ['linkedin-page'],
      },
      alsoTry: ['اعرض قنواتي في tidlly', 'وريني منشورات الأسبوع الجاي', 'جدول بوست الإصدار يوم الخميس'],
      compare: {
        title: 'تسجيل الدخول أم المفتاح البرمجي: أيهما أختار؟',
        sub: 'كلاهما يصل إلى أدوات tidlly نفسها. تسجيل الدخول لا يترك مفتاحًا تحفظه، والمفتاح يُقرأ من بيئتك.',
        head: ['الطريقة', 'تسجيل الدخول (OAuth)', 'مفتاح برمجي'],
        rows: [
          ['العنوان', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['أين تضيفه', 'من Chat: Open Customizations → MCP Servers → Add Server (+)‎، محفوظًا في Copilot Global', 'كتلة mcpServers في ‎~/.copilot/mcp-config.json'],
          ['أين يُحفظ السر', 'لا مفتاح: توافق على تسجيل الدخول في نافذة tidlly', 'في متغيّر بيئة. يحمل الملف ‎${TADWEEN_API_KEY} لا المفتاح'],
          ['كيف توقفه', 'ألغِ التطبيق من الإعدادات، التطبيقات المعتمدة', 'جدّد المفتاح من الإعدادات، API وMCP'],
        ],
        note: 'تستخدم هذه الخطوات Copilot harness. أما صيغة ‎.vscode/mcp.json القديمة، بكتلة servers وطلبات inputs، فتخص Local harness المتقادم، والخوادم التي تستخدم ‎${input:…} لا تُمرَّر إلى جلسات Copilot.',
      },
      prompts: [
        { tag: 'من الـworkspace', nets: ['linkedin'], title: 'انشر عمّا تغيّر', text: 'اكتب بوست لينكدإن عن التغييرات اللي في الـworkspace ده واحفظه مسودة.', lang: 'ar' },
        { tag: 'إصدار', nets: ['linkedin-page', 'threads'], title: 'جدول منشور الإصدار', text: 'جدول بوست الإصدار على صفحتنا في لينكدإن ونسخة قصيرة على ثريدز يوم الخميس الساعة 10.', lang: 'ar' },
        { tag: 'راجع الأسبوع', nets: ['linkedin-page', 'youtube'], title: 'اعرف ما سيُنشر', text: 'وريني منشورات الأسبوع الجاي يوم بيوم.', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['linkedin'], title: 'اكتب بالإنجليزية', text: 'Write a LinkedIn post about the library we released today and save it as a draft.', lang: 'en' },
      ],
      versus: {
        title: 'VS Code أم Cursor أم Claude Code؟',
        sub: 'الثلاثة يستطيعون النشر على tidlly وأنت تبرمج. هذه الصفحة عن GitHub Copilot في VS Code.',
        items: [
          { name: 'GitHub Copilot in VS Code', body: 'وكيل البرمجة Copilot من GitHub داخل محرر VS Code من Microsoft. أضف tidlly كخادم HTTP من MCP Servers، بتسجيل الدخول أو بمفتاح برمجي.', href: 'self' },
          { name: 'Cursor', body: 'محرر كود بالذكاء الاصطناعي. أضف tidlly إلى mcp.json واطلب من وكيله داخل المحرر، بتسجيل الدخول أو بمفتاح برمجي.', href: 'cursor' },
          { name: 'Claude Code', body: 'وكيل البرمجة من Anthropic في الطرفية. أمر claude mcp add واحد يضيف tidlly، ثم تسجّل الدخول من ‎/mcp.', href: 'claude-code' },
        ],
      },
      notes: [
        'في Copilot Business وEnterprise تكون سياسة «MCP servers in Copilot» معطّلة افتراضيًا، ويجب أن يفعّلها مسؤول المنظمة أو المؤسسة. ولا تخضع لها خطط Copilot Free وPro وPro+‎ وMax.',
        'يتشارك Copilot Global الخادم مع Copilot CLI على الجهاز نفسه، لكنه لا يُزامَن بين الأجهزة. وللأجهزة البعيدة وحاويات التطوير اضبط الخادم حيث يعمل Copilot.',
        'لا تحفظ المفتاح في ملف ‎.mcp.json مشترك في المستودع. وتذكر وثائق VS Code أن ملف الإعدادات الشخصي ليس مخزن أسرار كذلك.',
      ],
      trouble: [
        'لم يطلب VS Code تسجيل الدخول: استخدم Authenticate من إجراءات الخادم في الجلسة.',
        'لا يعمل على حساب العمل: في Copilot Business وEnterprise يجب أن يفعّل المسؤول سياسة «MCP servers in Copilot».',
        'مع المفتاح: يجب أن يكون TADWEEN_API_KEY مضبوطًا في البيئة التي يعمل فيها Copilot. أعد تشغيل VS Code بعد ضبطه، وتأكد أن المفتاح لم يُجدَّد.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـGitHub Copilot في VS Code؟',
          content: 'بعد اختيار Copilot في جلسة محادثة، شغّل Chat: Open Customizations واختر MCP Servers ثم Add Server (+)‎ في مجموعة User. اختر HTTP وأدخل ‎{api}/mcp-oauth-dynamic والمعرّف tadween، واختر Global ثم Copilot Global، وسجّل الدخول إلى tidlly حين يطلب VS Code.',
        },
        {
          title: 'هل ما زلت أستطيع استخدام ‎.vscode/mcp.json مع inputs؟',
          content: 'تعدّ وثائق VS Code صيغة servers مع طلبات inputs صيغة Local harness المتقادم، والخوادم التي تستخدم ‎${input:…} لا تُمرَّر إلى جلسات Copilot. استخدم الخطوات في هذه الصفحة بدلًا منها.',
        },
        {
          title: 'هل أستطيع إبقاء المفتاح خارج الملف؟',
          content: 'نعم. طريقة المفتاح تكتب ‎${TADWEEN_API_KEY} في الترويسة، فيحمل الملف إشارة إلى المتغيّر ويبقى المفتاح في بيئتك. ومع تسجيل الدخول لا مفتاح إطلاقًا.',
        },
        {
          title: 'شركتي تستخدم Copilot Business. هل سيعمل؟',
          content: 'فقط بعد أن يفعّل مسؤول المنظمة أو المؤسسة سياسة «MCP servers in Copilot»، وهي معطّلة افتراضيًا في Business وEnterprise. ولا تخضع لها خطط Copilot Free وPro وPro+‎ وMax.',
        },
      ],
    },
    'grok-build': {
      title: 'Grok Build MCP: جدولة منشوراتك على مواقع التواصل | tidlly',
      description: 'أضف tidlly إلى Grok Build بأمر grok mcp add واحد، بتسجيل الدخول في المتصفح أو بترويسة مفتاح برمجي، وجدول منشورات عن عملك من الطرفية.',
      h1: 'جدولة منشورات التواصل الاجتماعي مع Grok Build',
      bullets: ['أمر grok mcp add واحد يضيف tidlly', 'تسجيل دخول في المتصفح عند أول استخدام، أو مفتاح برمجي في ترويسة', 'انشر عن commits اليوم دون أن تغادر الطرفية'],
      blurb: 'أمر grok mcp add واحد في الطرفية',
      methods: {
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'أضف الخادم ثم سجّل الدخول',
          steps: [
            'شغّل الأمر الظاهر أعلاه في الطرفية لإضافة tidlly.',
            'شغّل grok داخل مشروعك. يتطلب tidlly OAuth، فتُفتح صفحة تسجيل الدخول في المتصفح عند أول استخدام؛ سجّل الدخول إلى tidlly ووافق.',
            'لتسجيل الدخول من جديد لاحقًا اكتب ‎/mcps واختر tadween واضغط i للمصادقة.',
          ],
        },
        key: {
          label: 'مفتاح برمجي',
          how: 'مفتاح يُمرَّر في ترويسة',
          steps: [
            'انسخ مفتاحك من صفحة API وMCP في إعدادات tidlly وضعه في متغيّر بيئة:',
            'أضف tidlly مع المفتاح في ترويسة. داخل علامات الاقتباس المزدوجة تضع الطرفية المفتاح نفسه عند تشغيل الأمر، فيُحفظ المفتاح في ‎~/.grok/config.toml:',
            'تحقّق من الإعداد ومن الاتصال:',
          ],
        },
      },
      connect: {
        title: 'أضف tidlly بأمر واحد',
        body: 'شغّل هذا في الطرفية ثم شغّل grok. تُفتح صفحة تسجيل الدخول إلى tidlly في المتصفح أول مرة يستخدمه Grok Build.',
      },
      demo: {
        lang: 'ar',
        prompt: 'بص على الـcommits بتاعة النهارده وجدول تحديث قصير على لينكدإن لـSett الساعة 5 العصر.',
        tools: [
          { tool: 'integrationList', label: 'وجد Sett على لينكدإن' },
          { tool: 'integrationSchedulePostTool', label: 'جدول منشورًا واحدًا' },
        ],
        reply: 'متجدول النهارده الساعة 17:00 على Sett.',
        posts: [{ net: 'linkedin-page', name: 'Sett', text: 'نزّلنا النهارده: فواتير أسرع بالعربي…', when: 'اليوم 17:00' }],
      },
      ask: {
        prompt: 'اكتب بوست لينكدإن من الـcommits بتاعة النهارده واحفظه مسودة.',
        reply: 'اتحفظ مسودة على صفحتكم في لينكدإن. هتلاقيه في تقويم tidlly تراجعه.',
        nets: ['linkedin-page'],
      },
      alsoTry: ['اعرض قنواتي في tidlly', 'إيه اللي متجدول الأسبوع ده؟', 'جدول بوست الإطلاق يوم الاتنين'],
      compare: {
        title: 'تسجيل الدخول أم المفتاح البرمجي: أيهما أستخدم؟',
        sub: 'كلاهما يصل إلى أدوات tidlly نفسها. تسجيل الدخول يحفظ رمزًا، وطريقة المفتاح تحفظ المفتاح نفسه في إعدادات Grok Build.',
        head: ['الطريقة', 'تسجيل الدخول (OAuth)', 'مفتاح برمجي'],
        rows: [
          ['العنوان', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['ما تشغّله', 'grok mcp add ثم grok، وتسجّل الدخول عند أول استخدام', 'grok mcp add مع ترويسة Authorization، ثم grok mcp doctor tadween'],
          ['أين يُحفظ السر', 'تُحفظ رموز OAuth في ‎~/.grok/mcp_credentials.json', 'يُحفظ المفتاح في ‎~/.grok/config.toml عند تشغيل الأمر'],
          ['كيف توقفه', 'ألغِ Grok Build من الإعدادات، التطبيقات المعتمدة', 'جدّد المفتاح من الإعدادات، API وMCP'],
        ],
        note: 'تُحفظ الخوادم افتراضيًا في ‎~/.grok/config.toml. أضف ‎--scope project ليُكتب الملف ‎.grok/config.toml في المجلد الحالي بدلًا منه.',
      },
      prompts: [
        { tag: 'من الـcommits', nets: ['linkedin'], title: 'حوّل commits اليوم إلى منشور', text: 'اكتب بوست لينكدإن من الـcommits بتاعة النهارده واحفظه مسودة.', lang: 'ar' },
        { tag: 'ملاحظات الإصدار', nets: ['linkedin-page', 'threads'], title: 'انشر ملاحظات الإصدار', text: 'اكتب بوست عن الإصدار من آخر tag وجدوله على صفحتنا في لينكدإن وعلى ثريدز يوم الاتنين الساعة 9.', lang: 'ar' },
        { tag: 'راجع الأسبوع', nets: ['linkedin-page'], title: 'اعرف ما هو مجدول', text: 'إيه اللي متجدول على صفحتنا في لينكدإن الأسبوع ده؟', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['linkedin'], title: 'اكتب بالإنجليزية', text: 'Write a short LinkedIn post about what we shipped today and save it as a draft.', lang: 'en' },
      ],
      versus: {
        title: 'Grok Build أم Cursor أم Claude Code؟',
        sub: 'لـGrok Build واجهتان: الطرفية، وتطبيق سطح المكتب المسمّى Agents Window، وهو Cursor سابقًا. هذه الصفحة عن الطرفية.',
        items: [
          { name: 'Grok Build', body: 'وكيل البرمجة من xAI، يعمل في الطرفية بالأمر grok. أمر grok mcp add واحد يضيف tidlly، بتسجيل الدخول أو بمفتاح برمجي.', href: 'self' },
          { name: 'Cursor', body: 'تطبيق سطح المكتب الذي تسمّيه وثائق Grok Build باسم Agents Window. يقرأ ‎~/.cursor/mcp.json، وخطواته في صفحته.', href: 'cursor' },
          { name: 'Claude Code', body: 'وكيل البرمجة من Anthropic في الطرفية. أمر claude mcp add واحد يضيف tidlly، ثم تسجّل الدخول من ‎/mcp.', href: 'claude-code' },
        ],
      },
      notes: [
        'تسجّل الدخول إلى Grok Build نفسه بحساب SpaceXSI، أو بالمتغيّر XAI_API_KEY في CI.',
        'تحمّل الطرفية أيضًا الخوادم من ‎~/.claude.json و‎.cursor/mcp.json و‎.mcp.json، فقد يظهر خادم tidlly الذي أعددته لـClaude Code أو Cursor دون أن تضيفه من جديد. ويبيّن الأمر grok inspect مصدر كل خادم.',
        'تُحفظ رموز OAuth في ‎~/.grok/mcp_credentials.json.',
        'يستطيع مسؤولو Enterprise حصر خوادم MCP المسموح بتشغيلها في قائمة.',
      ],
      trouble: [
        'تحتاج إلى تسجيل الدخول من جديد: اكتب ‎/mcps واختر tadween واضغط i للمصادقة.',
        'مع المفتاح: شغّل grok mcp doctor tadween للتحقق من الإعداد ومن الاتصال، وتأكد أن المفتاح لم يُجدَّد.',
        'لا يرى Grok Build أي قنوات: اربط حساباتك الاجتماعية في tidlly أولًا، ثم اطلب منه عرض قنواتك.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـGrok Build؟',
          content: 'شغّل grok mcp add --transport http tadween ‎{api}/mcp-oauth-dynamic في الطرفية، ثم شغّل grok داخل مشروعك. تُفتح صفحة تسجيل الدخول في المتصفح عند أول استخدام؛ سجّل الدخول إلى tidlly ووافق.',
        },
        {
          title: 'هل Grok Build هو نفسه Cursor؟',
          content: 'تغطي وثائق Grok Build واجهتين. الطرفية، وتعمل بالأمر grok، هي موضوع هذه الصفحة. أما تطبيق سطح المكتب Agents Window فهو Cursor سابقًا ويستخدم ‎~/.cursor/mcp.json، وخطواته في صفحة Cursor.',
        },
        {
          title: 'أين ينتهي مفتاحي البرمجي؟',
          content: 'تضع أمثلة Grok Build نفسها الترويسة بين علامات اقتباس مزدوجة، فتستبدل الطرفية ‎${TADWEEN_API_KEY} بالمفتاح عند تشغيل الأمر، ويُحفظ المفتاح نفسه في ‎~/.grok/config.toml. أبقِ ذلك الملف خاصًّا، أو استخدم تسجيل الدخول، فلا يحتاج مفتاحًا.',
        },
        {
          title: 'أضفت tidlly إلى Claude Code أو Cursor من قبل. هل أضيفه من جديد؟',
          content: 'ربما لا. تحمّل طرفية Grok Build أيضًا الخوادم من ‎~/.claude.json و‎.cursor/mcp.json و‎.mcp.json. شغّل grok inspect لترى مصدر كل خادم.',
        },
      ],
    },
    perplexity: {
      title: 'موصِّل Perplexity MCP: جدولة منشوراتك على مواقع التواصل | tidlly',
      description: 'أضف tidlly إلى Perplexity كموصِّل MCP مخصّص من Plugins وسجّل الدخول، ثم ابحث في موضوع وجدول المنشور عنه. ويعمل في Perplexity Computer أيضًا.',
      h1: 'جدولة منشورات التواصل الاجتماعي مع Perplexity',
      bullets: ['موصِّل MCP بعيد مخصّص، تضيفه من Plugins', 'تسجيل دخول بـ tidlly: بلا Client ID وبلا مفتاح برمجي', 'موصِّل واحد لـPerplexity وPerplexity Computer'],
      blurb: 'موصِّل MCP مخصّص من Plugins، بتسجيل الدخول',
      methods: {
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'موصِّل MCP بعيد مخصّص',
          steps: [
            'افتح Plugins من الشريط الجانبي.',
            'افتح Add custom → Add MCP connector، ثم اختر Remote في النافذة. وفي تطبيق Mac المسار هو Add custom → Connector → Add MCP connector.',
            'أدخل اسمًا في Name، مثل tidlly، وعنوان MCP server URL الظاهر أعلاه.',
            'تحت Advanced اجعل Authentication على OAuth وTransport على Streamable HTTP. واترك Network access على Public.',
            'ضع علامة في مربع الإقرار، ثم اختر Add.',
            'اختر بطاقة الموصِّل لتبدأ المصادقة، ثم سجّل الدخول إلى tidlly ووافق. يدعم tidlly التسجيل الديناميكي للعملاء، فلا حاجة إلى Client ID أو Client Secret.',
            'لاستخدامه اختر + في شريط البحث ثم Use a plugin، أو اذكره بعلامة @ في طلبك.',
          ],
        },
      },
      connect: {
        title: 'أضف tidlly من Plugins في Perplexity',
        body: 'من Plugins أضف موصِّل MCP بعيدًا بهذا العنوان مع OAuth وStreamable HTTP. ثم اختر بطاقته وسجّل الدخول إلى tidlly.',
      },
      demo: {
        lang: 'ar',
        prompt: 'لخّص أخبار قواعد الفينتك في مصر الأسبوع ده في بوست لينكدإن لـRakeeza وجدوله الخميس الساعة 10.',
        tools: [
          { tool: 'integrationList', label: 'وجد Rakeeza على لينكدإن' },
          { tool: 'integrationSchedulePostTool', label: 'جدول منشورًا واحدًا' },
        ],
        reply: 'متجدول الخميس الساعة 10:00، والمصادر التلاتة في آخر البوست.',
        posts: [{ net: 'linkedin-page', name: 'Rakeeza', text: '3 تغييرات في قواعد الفينتك الأسبوع ده…', when: 'الخميس 10:00' }],
      },
      ask: {
        prompt: 'حوّل إجابتك الأخيرة لبوست لينكدإن لصفحتنا وجدوله بكرة الساعة 9.',
        reply: 'تمام. اتجدول على صفحتكم في لينكدإن بكرة الساعة 9:00، والمصادر في آخره.',
        nets: ['linkedin-page'],
      },
      alsoTry: ['اعرض قنواتي في tidlly', 'إيه اللي على التقويم الأسبوع الجاي؟', 'احفظه مسودة بدل الجدولة'],
      compare: {
        title: 'من يستطيع إضافة tidlly في Perplexity؟',
        sub: 'يذكر مركز مساعدة Perplexity من يستطيع إضافة موصِّل مخصّص، لكنه أقل تحديدًا في الخطط.',
        head: ['الحساب', 'الموصِّلات المخصّصة', 'من يضيف tidlly'],
        rows: [
          ['حسابك الشخصي', 'يذكر Perplexity أن بعض خوادم MCP المخصّصة مقصورة على Pro أو Max أو Enterprise، ولا يحدّد أيها', 'أنت، من Plugins → Add custom'],
          ['عضو في مؤسسة Enterprise', 'معطّلة افتراضيًا', 'أنت، بعد أن يفعّل المسؤول خيار Allow members to add custom connectors'],
          ['مؤسسة Enterprise كلها', 'نعم. والموصِّلات الجديدة تبدأ معطّلة', 'المسؤول، من Organization settings → Connectors → Custom connector'],
        ],
        note: 'من مركز مساعدة Perplexity المرتبط أعلاه. الخطط تتغير، فراجعه لمعرفة القائمة الحالية.',
      },
      prompts: [
        { tag: 'ابحث ثم انشر', nets: ['linkedin'], title: 'حوّل بحثًا إلى منشور', text: 'ابحث عن اللي اتغير في قواعد الفينتك في مصر الأسبوع ده واكتب مسودة بوست لينكدإن على البروفايل بتاعي، ومعاها المصادر.', lang: 'ar' },
        { tag: 'من إجابة', nets: ['linkedin-page', 'facebook'], title: 'حوّل إجابة إلى منشورات', text: 'حوّل إجابتك الأخيرة لبوست على صفحتنا في لينكدإن وصفحتنا على فيسبوك، وجدولهم هما الاتنين بكرة الساعة 9.', lang: 'ar' },
        { tag: 'ملخص أسبوعي', nets: ['linkedin-page'], title: 'اكتب ملخصًا أسبوعيًا', text: 'هات أهم 5 أخبار في مجالنا الأسبوع ده واحفظ بوست ملخص مسودة ليوم الحد.', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['linkedin'], title: 'اكتب بالإنجليزية', text: 'Research this week’s market news and write a LinkedIn post from it in English.', lang: 'en' },
      ],
      versus: {
        title: 'Perplexity أم ChatGPT أم Claude؟',
        sub: 'هذه الصفحة عن Perplexity، وعن Perplexity Computer الذي يشاركه صفحة Plugins.',
        items: [
          { name: 'Perplexity', body: 'محرك الإجابات بالذكاء الاصطناعي من Perplexity ووكيله Perplexity Computer، على الويب وسطح المكتب والجوال. يتشاركان صفحة Plugins واحدة: أضف tidlly منها كموصِّل بعيد مخصّص وسجّل الدخول.', href: 'self' },
          { name: 'ChatGPT', body: 'مساعد المحادثة من OpenAI. أضف tidlly هناك كخادم MCP مخصّص من Plugins في ChatGPT على الويب، وسجّل الدخول.', href: 'chatgpt' },
          { name: 'Claude', body: 'مساعد المحادثة على claude.ai وClaude Desktop. أضف tidlly هناك كموصِّل مخصّص واطلب في المحادثة.', href: 'claude' },
        ],
      },
      notes: [
        'الموصِّل الذي تربطه يصبح مربوطًا بحسابك في كل مكان، ومنه Perplexity Computer.',
        'يذكر Perplexity أن بعض خوادم MCP المخصّصة مقصورة على Pro أو Max أو Enterprise، لكنه لا يحدّد الخطط التي تشملها.',
        'في مؤسسة Enterprise لا يضيف الأعضاء موصِّلاتهم إلا بعد أن يفعّل المسؤول خيار Allow members to add custom connectors، وهو معطّل افتراضيًا.',
        'خيار API Key في النموذج لا يوثّق طريقة إرسال المفتاح، ولا يحتوي النموذج حقلًا لترويسات مخصّصة. استخدم OAuth.',
      ],
      trouble: [
        'لا تستطيع إضافة موصِّل مخصّص: قد لا تشمل خطتك خوادم MCP المخصّصة، أو لم يسمح مسؤول Enterprise للأعضاء بإضافتها.',
        'الموصِّل لا يتصل: تأكد أن العنوان ينتهي بـ‎/mcp-oauth-dynamic، وأن Authentication على OAuth وأن Transport على Streamable HTTP.',
        'لا يستخدم Perplexity tidlly: اختر + في شريط البحث ثم Use a plugin، أو اذكر الموصِّل بعلامة @.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـPerplexity؟',
          content: 'افتح Plugins ثم Add custom → Add MCP connector، واختر Remote. أدخل اسمًا والعنوان ‎{api}/mcp-oauth-dynamic، وتحت Advanced اجعل Authentication على OAuth وTransport على Streamable HTTP، وضع علامة الإقرار واختر Add. ثم اختر بطاقة الموصِّل وسجّل الدخول إلى tidlly.',
        },
        {
          title: 'هل يعمل في Perplexity Computer؟',
          content: 'نعم. الموصِّلات موجودة في صفحة Plugins في Perplexity Computer، والموصِّل الذي تربطه يصبح مربوطًا بحسابك في كل مكان، ومنه Perplexity Computer.',
        },
        {
          title: 'هل أحتاج مفتاحًا برمجيًا أو Client ID؟',
          content: 'لا. اختر OAuth. يدعم tidlly التسجيل الديناميكي للعملاء، فلا يحتاج Perplexity إلى Client ID أو Client Secret. في النموذج خيار API Key أيضًا، لكن Perplexity لا يوثّق طريقة إرسال ذلك المفتاح، فلا تستخدمه هذه الصفحة.',
        },
        {
          title: 'أي خطة Perplexity أحتاج؟',
          content: 'يذكر مركز مساعدة Perplexity أن بعض الموصِّلات وخوادم MCP المخصّصة مقصورة على Pro أو Max أو Enterprise، ولا يحدّد أيها. راجع مركز المساعدة المرتبط أعلاه لمعرفة ما تشمله خطتك.',
        },
      ],
    },
    claude: {
      title: 'موصِّل Claude MCP: جدولة منشورات التواصل الاجتماعي | tidlly',
      description: 'أضف tidlly إلى Claude كموصِّل مخصّص على الويب أو سطح المكتب، وسجّل الدخول، واطلب من Claude كتابة منشوراتك وجدولتها. الخطوات وأمثلة الطلبات.',
      h1: 'جدولة منشورات التواصل الاجتماعي مع Claude',
      bullets: ['موصِّل مخصّص على claude.ai وClaude Desktop', 'خطّط منشوراتك واكتبها وجدولها بطلب بسيط', 'تسجيل دخول بـ tidlly، أو مفتاح برمجي'],
      blurb: 'موصِّل مخصّص على الويب وسطح المكتب',
      methods: {
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'موصِّل مخصّص، على الويب أو سطح المكتب',
          steps: [
            'افتح Customize → Connectors (claude.ai/customize/connectors) على الويب أو في Claude Desktop.',
            'اضغط ‎+ Add ثم Add custom connector.',
            'أدخل عنوان خادم MCP الظاهر أعلاه، ثم اضغط Continue.',
            'راجع الاسم الذي ملأه Claude، مثل tidlly.',
            'تحت Sign-in method اختر OAuth.',
            'في طريقة تعريف Claude بنفسه اختر Automatic registration (DCR)، ويظهر في بعض النوافذ باسم Register automatically.',
            'اضغط Add.',
            'إن ظهر على الموصِّل زر Connect فاضغطه وسجّل الدخول إلى tidlly.',
            'في المحادثة اضغط + ثم Connectors، وفعّل tidlly لهذه المحادثة.',
          ],
        },
        key: {
          label: 'مفتاح برمجي',
          how: 'الموصِّل نفسه، بمفتاحك',
          steps: [
            'افتح Customize → Connectors (claude.ai/customize/connectors) على الويب أو في Claude Desktop.',
            'اضغط ‎+ Add ثم Add custom connector.',
            'أدخل عنوان خادم MCP التالي، ثم اضغط Continue:',
            'راجع الاسم الذي ملأه Claude، مثل tidlly.',
            'تحت Sign-in method اختر API key.',
            'الصق مفتاحك البرمجي من صفحة API وMCP في إعدادات tidlly. وتحت Send as اختر Authorization: Bearer. يضيف Claude كلمة Bearer بنفسه، فأدخل المفتاح وحده:',
            'اضغط Add.',
            'في المحادثة اضغط + ثم Connectors، وفعّل tidlly لهذه المحادثة.',
          ],
        },
      },
      connect: {
        title: 'الصق عنوانًا واحدًا في Claude',
        body: 'الصق هذا العنوان في Claude من Customize → Connectors → Add custom connector، واختر OAuth، ثم سجّل الدخول إلى tidlly حين يطلب Claude.',
      },
      demo: {
        lang: 'ar',
        prompt: 'خطّط 3 بوستات لـCairo Coffee Co. الأسبوع الجاي على فيسبوك وإنستغرام ولينكدإن، واحد منهم بالإنجليزي، وجدولهم الاتنين والأربع والجمعة الساعة 8:30.',
        tools: [
          { tool: 'integrationList', label: 'وجد Cairo Coffee Co. على فيسبوك وإنستغرام ولينكدإن' },
          { tool: 'integrationSchedulePostTool', label: 'جدول 3 منشورات' },
        ],
        reply: 'التلاتة على التقويم، وبوست الأربع على إنستغرام بالإنجليزي.',
        posts: [
          { net: 'facebook', name: 'Cairo Coffee Co.', text: 'بن جديد من سيدامو وصل…', when: 'الاثنين 08:30' },
          { net: 'instagram', name: 'Cairo Coffee Co.', text: 'Cupping session this Thursday at 18:00…', when: 'الأربعاء 08:30' },
          { net: 'linkedin-page', name: 'Cairo Coffee Co.', text: 'تعرّف على الفريق اللي ورا المحمصة الجديدة…', when: 'الجمعة 08:30' },
        ],
      },
      ask: {
        prompt: 'جدول بوست على صفحتنا في لينكدإن بكرة الساعة 9 نرحب فيه بمنى في الفريق. خليه قصير ودافي.',
        reply: 'تمام. لقيت صفحتك على لينكدإن وجدولت البوست بكرة الساعة 9:00. أعملك نسخة إنجليزي للخميس؟',
        nets: ['linkedin-page'],
      },
      alsoTry: ['اعرض قنواتي في tidlly', 'خطّط الأسبوع الجاي على إنستغرام', 'احفظه مسودة بدل الجدولة'],
      compare: {
        title: 'أي خطط Claude تستطيع إضافة tidlly؟',
        sub: 'يتصل tidlly بـClaude كموصِّل مخصّص. خطط Free وPro وMax وUltra وTeam وEnterprise كلها تستطيع إضافته، ومن يضيفه يختلف حسب الخطة.',
        head: ['خطة Claude', 'الموصِّلات المخصّصة', 'من يضيف tidlly'],
        rows: [
          ['Free', 'نعم، موصِّل مخصّص واحد', 'أنت، من Customize → Connectors'],
          ['Pro وMax وUltra', 'نعم', 'أنت، من Customize → Connectors'],
          ['Team', 'نعم', 'المالك أو المالك الأساسي، من Organization settings → Connectors؛ ثم يضغط كل عضو Connect'],
          ['Enterprise', 'نعم', 'المالك أو المالك الأساسي أو دور مخصّص يدير Libraries، من Organization settings → Connectors؛ ثم يضغط كل عضو Connect'],
        ],
        note: 'يتصل Claude من خوادم Anthropic لا من جهازك، لذلك يعمل الموصِّل الذي تضيفه على claude.ai وClaude Desktop، وفي Cowork إن كانت خطتك تشمله. مركز مساعدة Claude المرتبط أعلاه فيه الخطط الحالية.',
      },
      prompts: [
        { tag: 'خطة الأسبوع', nets: ['facebook', 'instagram', 'linkedin'], title: 'خطّط أسبوعك على مواقع التواصل', text: 'خطّط لي 3 بوستات للأسبوع الجاي، واحد على فيسبوك وواحد على إنستغرام وواحد على لينكدإن، وجدولهم الاتنين والأربع والجمعة الساعة 8:30.', lang: 'ar' },
        { tag: 'من ملاحظات', nets: ['linkedin'], title: 'حوّل ملاحظاتك إلى منشور', text: 'اكتب بوست لينكدإن من ملاحظات الاجتماع دي وحطه مسودة يوم الاتنين.', lang: 'ar' },
        { tag: 'راجع التقويم', nets: ['instagram', 'youtube'], title: 'اعرف ما سيُنشر', text: 'وريني كل المنشورات المتجدولة الأسبوع الجاي يوم بيوم.', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['threads'], title: 'اكتب بالإنجليزية', text: 'Write a Threads post about our new offer and save it as a draft for Thursday.', lang: 'en' },
      ],
      versus: {
        title: 'Claude أم Claude Code أم Cowork: أيها هذه الصفحة؟',
        sub: 'هي ثلاثة منتجات من Anthropic، وكلٌّ منها يتصل بـ tidlly. هذه الصفحة عن Claude، مساعد المحادثة.',
        items: [
          { name: 'Claude', body: 'مساعد المحادثة على claude.ai وClaude Desktop. أضف tidlly كموصِّل مخصّص واطلب في المحادثة. بلا طرفية ولا مفتاح.', href: 'self' },
          { name: 'Claude Code', body: 'وكيل البرمجة من Anthropic في الطرفية. أمر claude mcp add واحد يضيف tidlly، ثم تسجّل الدخول من ‎/mcp.', href: 'claude-code' },
          { name: 'Cowork', body: 'مساحة Claude لإنجاز المهام المتعددة الخطوات، على الويب وسطح المكتب والجوال. بعد إضافة tidlly في Claude يصبح الموصِّل نفسه متاحًا في Cowork.', href: 'claude-cowork' },
        ],
      },
      notes: [
        'الموصِّلات المخصّصة متاحة في خطط Claude المجانية وPro وMax وUltra وTeam وEnterprise. الخطة المجانية تسمح بموصِّل مخصّص واحد.',
        'يتصل Claude من خوادم Anthropic، لذلك يعمل الموصِّل نفسه على claude.ai وClaude Desktop، وفي Cowork إن كانت خطتك تشمله.',
        'لا يمكن تعديل عنوان الموصِّل المخصّص ولا بيانات اعتماده. لتغييرها احذفه وأضفه من جديد.',
      ],
      trouble: [
        'لا يرى Claude أي قنوات: اربط حساباتك الاجتماعية في tidlly أولًا، ثم اطلب من Claude عرض قنواتك.',
        'tidlly لا يظهر في المحادثة: اضغط + → Connectors وفعّل tidlly لهذه المحادثة.',
        'يطلب Claude تسجيل الدخول مجددًا: افتح Customize → Connectors، واضغط Connect على tidlly ووافق على مساحة عملك مرة أخرى.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـClaude؟',
          content: 'في Claude افتح Customize → Connectors، واضغط ‎+ Add ثم Add custom connector. أدخل ‎{api}/mcp-oauth-dynamic واضغط Continue، واختر OAuth طريقةً لتسجيل الدخول ثم Automatic registration (DCR)، واضغط Add، وسجّل الدخول إلى tidlly ووافق على مساحة عملك.',
        },
        {
          title: 'هل أحتاج مفتاحًا برمجيًا مع Claude؟',
          content: 'ليس مع تسجيل الدخول: تسجّل الدخول إلى tidlly في نافذة وتوافق. وتقبل الموصِّلات المخصّصة في Claude مفتاحًا برمجيًا أيضًا، بالعنوان ‎{api}/mcp وبإرساله في Authorization: Bearer. لكن في خطط Team وEnterprise يتشارك كل من يستخدم الموصِّل المفتاح نفسه، فتسجيل الدخول أفضل هناك.',
        },
        {
          title: 'أي خيار أختار لعميل OAuth؟',
          content: 'اختر Automatic registration (DCR)، ويظهر في بعض النوافذ باسم Register automatically. يدعم tidlly التسجيل الديناميكي للعملاء، فيسجّل Claude نفسه في أول اتصال.',
        },
        {
          title: 'ما الفرق بين Claude وClaude Code وCowork؟',
          content: 'Claude هو مساعد المحادثة على الويب وسطح المكتب والجوال. وCowork مساحة Claude لإنجاز المهام المتعددة الخطوات، ويمكنه استخدام الموصِّل نفسه. أما Claude Code فوكيل البرمجة في الطرفية، وله أمر إعداد خاص من سطر واحد.',
        },
      ],
    },
    gemini: {
      title: 'Gemini MCP: جدولة منشوراتك على مواقع التواصل | tidlly',
      description: 'أضف tidlly إلى تطبيق Gemini كتطبيق مخصّص، وسجّل الدخول، واطلب من Gemini كتابة منشوراتك وجدولتها. متاح حاليًا لحسابات Google الشخصية داخل الولايات المتحدة وبالإنجليزية.',
      h1: 'جدولة منشورات التواصل الاجتماعي مع Gemini',
      bullets: ['تطبيق مخصّص تضيفه من Connected Apps في Gemini على الويب', 'اكتب منشوراتك وراجعها وجدولها بطلب بسيط', 'داخل الولايات المتحدة فقط، لمن بلغ 18 عامًا، بحساب Google شخصي، وبالإنجليزية، مع تفعيل History'],
      blurb: 'تطبيق مخصّص في Gemini على الويب، داخل الولايات المتحدة فقط',
      methods: {
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'تطبيق مخصّص في Gemini على الويب',
          steps: [
            'من حاسوبك افتح gemini.google.com.',
            'في الأسفل اضغط Settings ثم Connected Apps. وإن لم تجد Connected Apps فاضغط Personal Intelligence أولًا ثم Connected Apps.',
            'تحت Custom apps استخدم خانة Add a custom app link to get started، أو اضغط Add a custom app إن كنت قد ربطت تطبيقًا من قبل.',
            'أدخل عنوان خادم MCP الظاهر أعلاه. يدعم tidlly التسجيل الديناميكي للعملاء (Dynamic Client Registration)، فلا تحتاج إلى فتح Advanced features ولا إلى إدخال بيانات اعتماد.',
            'اضغط Next واتبع التعليمات الظاهرة على الشاشة لتسجّل الدخول إلى tidlly وتوافق على الوصول.',
            'في المحادثة اكتب @ واختر تطبيق tidlly لتتأكد أن Gemini يستخدمه.',
          ],
        },
      },
      connect: {
        title: 'الصق عنوانًا واحدًا في Gemini',
        body: 'في Gemini على الويب افتح Settings ثم Connected Apps، وأضف تطبيقًا مخصّصًا بهذا العنوان. اضغط Next ثم سجّل الدخول إلى tidlly.',
      },
      demo: {
        lang: 'en',
        prompt: 'Write an Instagram post for Sahel Bakery about our weekend brunch menu and schedule it for Friday at 10:00.',
        tools: [
          { tool: 'integrationList', label: 'وجد Sahel Bakery على إنستغرام' },
          { tool: 'integrationSchedulePostTool', label: 'جدول منشورًا واحدًا' },
        ],
        reply: 'Scheduled, once you confirmed it. It goes out on Sahel Bakery on Friday at 10:00.',
        posts: [{ net: 'instagram', name: 'Sahel Bakery', text: 'Weekend brunch is back: shakshuka, fresh simit…', when: 'Fri 10:00' }],
      },
      ask: {
        prompt: 'What is going out on our Facebook page this week?',
        reply: 'Two posts: Tuesday at 09:00 and Thursday at 18:30. Want me to draft one for Saturday?',
        nets: ['facebook'],
      },
      alsoTry: ['List my tidlly channels', 'Save a draft for Thursday', 'Turn this note into a post'],
      compare: {
        title: 'من يستطيع إضافة tidlly إلى Gemini اليوم؟',
        sub: 'تذكر صفحة مساعدة Google شروط التطبيقات المخصّصة في Gemini. و tidlly تطبيق مخصّص، فتنطبق عليه كلها.',
        head: ['الشرط', 'ما تذكره صفحة مساعدة Google', 'ما يعنيه ذلك'],
        rows: [
          ['البلد والعمر', 'أن تكون قد بلغت 18 عامًا وأن تكون داخل الولايات المتحدة', 'خارج الولايات المتحدة لا يتيح Gemini التطبيقات المخصّصة'],
          ['حساب Google', 'حساب شخصي، لا حساب عمل ولا حساب مدرسة حاليًا', 'أضف tidlly من حساب شخصي'],
          ['اللغة وHistory', 'بالإنجليزية فقط حاليًا، مع تفعيل History', 'لا تتاح التطبيقات المخصّصة ما دام History معطّلًا'],
          ['أين تضيفه', 'في Gemini على الويب فقط', 'بعد الربط يعمل tidlly في تطبيق Gemini على الجوال أيضًا'],
          ['تسجيل الدخول', 'التسجيل الديناميكي للعملاء، أو بيانات اعتماد OAuth تدخلها بنفسك', 'يسجّل Gemini نفسه لدى tidlly، ولا خيار لمفتاح برمجي'],
        ],
        note: 'من صفحة مساعدة Google المرتبطة أعلاه. تصف الصفحة قيدَي نوع الحساب واللغة بأنهما حاليّان، فراجعها للقائمة الحالية.',
      },
      prompts: [
        { tag: 'خطّط أسبوعًا', nets: ['facebook', 'instagram'], title: 'خطّط أسبوعك على الشبكات', text: 'Plan three posts for next week from these notes, on Facebook and Instagram, and schedule them Monday, Wednesday and Friday at 9:00.', lang: 'en' },
        { tag: 'راجع الأسبوع', nets: ['instagram', 'youtube'], title: 'اعرف ما هو مجدول', text: 'What is scheduled on Instagram and YouTube this week?', lang: 'en' },
        { tag: 'مسودة أولًا', nets: ['linkedin-page'], title: 'احفظ مسودة للمراجعة', text: 'Save a draft for our LinkedIn page about the new branch for Thursday. Don’t schedule it yet.', lang: 'en' },
        { tag: 'منشور بالعربية', nets: ['facebook'], title: 'اطلب منشورًا بالعربية', text: 'Write a Facebook post in Egyptian Arabic about our Ramadan opening hours and save it as a draft.', lang: 'en' },
      ],
      versus: {
        title: 'Gemini أم ChatGPT أم Claude؟',
        sub: 'ثلاثة مساعدي محادثة يستطيعون إضافة tidlly كخادم MCP بعيد. هذه الصفحة عن Gemini، مساعد Google.',
        items: [
          { name: 'Gemini', body: 'مساعد المحادثة من Google على gemini.google.com وفي تطبيق Gemini على الجوال. أضف tidlly كتطبيق مخصّص على الويب ثم اكتب @ لاستخدامه. داخل الولايات المتحدة فقط.', href: 'self' },
          { name: 'ChatGPT', body: 'مساعد المحادثة من OpenAI. أضف tidlly كخادم MCP مخصّص من Plugins، وتوثّقه OpenAI لخطط Business وEnterprise وEdu.', href: 'chatgpt' },
          { name: 'Claude', body: 'مساعد المحادثة من Anthropic. أضف tidlly كموصِّل مخصّص على الويب أو سطح المكتب، بتسجيل الدخول أو بمفتاح برمجي.', href: 'claude' },
        ],
      },
      notes: [
        'تتيح Google التطبيقات المخصّصة في Gemini لمن بلغ 18 عامًا وكان داخل الولايات المتحدة فقط، بحساب Google شخصي وبالإنجليزية. حسابات العمل والمدارس لا تستطيع استخدامها حاليًا.',
        'يجب أن يكون History مفعّلًا. لا تتاح التطبيقات المخصّصة وهو معطّل.',
        'لا تربط تطبيقًا مخصّصًا إلا من Gemini على الويب. وبعد الربط يعمل في تطبيق Gemini على الجوال أيضًا.',
        'يطلب Gemini تأكيدك قبل أي إجراء كتابة، مثل جدولة منشور.',
        'الأمثلة في هذه الصفحة بالإنجليزية، لأن Google تتيح التطبيقات المخصّصة بالإنجليزية فقط حاليًا.',
      ],
      trouble: [
        'لا تظهر Connected Apps: اضغط Personal Intelligence أولًا. وتحتاج التطبيقات المخصّصة إلى حساب Google شخصي، داخل الولايات المتحدة، بالإنجليزية، مع تفعيل History.',
        'لا يستخدم Gemini tidlly: اكتب @ في المحادثة واختر تطبيق tidlly.',
        'لا يبدأ تسجيل الدخول: تأكد أن العنوان ينتهي بـ‎/mcp-oauth-dynamic واترك Advanced features مغلقة. لا يستطيع Gemini إرسال مفتاح برمجي.',
        'لا يرى Gemini أي قنوات: اربط حساباتك الاجتماعية في tidlly أولًا، ثم اطلب منه عرض قنواتك.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـGemini؟',
          content: 'من حاسوبك افتح gemini.google.com واضغط Settings ثم Connected Apps. وتحت Custom apps أضف تطبيقًا مخصّصًا بالعنوان ‎{api}/mcp-oauth-dynamic، واضغط Next، ثم سجّل الدخول إلى tidlly ووافق على الوصول. وفي المحادثة اكتب @ واختر تطبيق tidlly.',
        },
        {
          title: 'من يستطيع استخدام التطبيقات المخصّصة في Gemini؟',
          content: 'تذكر صفحة مساعدة Google أنك يجب أن تكون قد بلغت 18 عامًا وأن تكون داخل الولايات المتحدة، بحساب Google شخصي، وأن التطبيقات المخصّصة بالإنجليزية فقط حاليًا. حسابات العمل والمدارس لا تستطيع استخدامها بعد، ويجب أن يكون History مفعّلًا.',
        },
        {
          title: 'هل أحتاج مفتاحًا برمجيًا مع Gemini؟',
          content: 'لا. تعرض صفحة مساعدة Google طريقتين لتسجيل الدخول: التسجيل الديناميكي للعملاء، أو بيانات اعتماد OAuth تدخلها بنفسك، ولا تعرض ترويسة مخصّصة، فلا يستطيع Gemini إرسال مفتاح tidlly البرمجي. ويدعم tidlly التسجيل الديناميكي، فيكفي أن تسجّل الدخول وتوافق.',
        },
        {
          title: 'هل يعمل في تطبيق Gemini على الجوال؟',
          content: 'تضيف tidlly من Gemini على الويب. وبعد ربطه يعمل في تطبيق Gemini على الجوال أيضًا.',
        },
        {
          title: 'هل هذه الصفحة عن Gemini CLI؟',
          content: 'لا، بل عن تطبيق Gemini. يذكر إشعار Google الخاص بـGemini Code Assist للأفراد أن تلك الحسابات لم تعد تستطيع استخدام خيار Login with Google للوصول إلى Gemini CLI، ولذلك لا تعرض هذه الصفحة خطوات له.',
        },
      ],
    },
    'grok-bot': {
      title: 'Grok Bot MCP: جدولة منشوراتك على مواقع التواصل | tidlly',
      description: 'أضف tidlly إلى Grok Bot كموصِّل مخصّص من تطبيق سطح المكتب، بتسجيل الدخول أو بمفتاح برمجي في ترويسة، واطلب من الـBot كتابة منشوراتك وجدولتها.',
      h1: 'جدولة منشورات التواصل الاجتماعي مع Grok Bot',
      bullets: ['موصِّل مخصّص تضيفه من Connect apps في تطبيق Grok Bot لسطح المكتب', 'تسجيل دخول بـ tidlly، أو مفتاح برمجي في ترويسة', 'يأتي Grok Bot مع خطط Premium وSuper وUltra في The X Subscription، لا مع Plus'],
      blurb: 'موصِّل مخصّص في تطبيق سطح المكتب',
      methods: {
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'موصِّل مخصّص في تطبيق سطح المكتب',
          steps: [
            'في تطبيق Grok Bot لسطح المكتب افتح Connect apps من الشريط الجانبي واختر Add a custom connector في الأسفل.',
            'اكتب اسمًا في خانة Name، مثل tidlly، واختر Remote HTTPS في خانة Type.',
            'أدخل العنوان الظاهر أعلاه في خانة Server URL. واترك OAuth Client ID فارغة، فـ tidlly يدعم التسجيل الديناميكي للعملاء (Dynamic Client Registration).',
            'اختر Add plugin لحفظه.',
            'حين يطلب منك Grok Bot الضغط على Authorize أو Authenticate، أكمل تسجيل الدخول إلى tidlly في المتصفح. وإن ظهر في التطبيق Needs auth فافتحه واختر Authenticate.',
            'تأكد أن tidlly يظهر تحت Installed. وفي المحادثة اكتب @ لإرفاقه بمهمة.',
          ],
        },
        key: {
          label: 'مفتاح برمجي',
          how: 'الموصِّل نفسه، بمفتاحك في ترويسة',
          steps: [
            'في تطبيق Grok Bot لسطح المكتب افتح Connect apps واختر Add a custom connector في الأسفل.',
            'اكتب اسمًا في خانة Name، واختر Remote HTTPS في خانة Type، وأدخل هذا العنوان في خانة Server URL:',
            'تحت HTTP headers أضف ترويسة Authorization قيمتها كلمة Bearer يليها مفتاحك البرمجي من صفحة API وMCP في إعدادات tidlly:',
            'اختر Add plugin لحفظه.',
          ],
        },
      },
      connect: {
        title: 'أضف tidlly كموصِّل مخصّص',
        body: 'في تطبيق Grok Bot لسطح المكتب افتح Connect apps واختر Add a custom connector. اختر Remote HTTPS والصق هذا العنوان في خانة Server URL، ثم سجّل الدخول إلى tidlly حين يطلب Grok Bot.',
      },
      demo: {
        lang: 'ar',
        prompt: 'اكتب ملخص تحديثات المنتج الأسبوع ده بوست لينكدإن لصفحة Rakeeza وجدوله يوم الاتنين الساعة 9.',
        tools: [
          { tool: 'integrationList', label: 'وجد Rakeeza على لينكدإن' },
          { tool: 'integrationSchedulePostTool', label: 'جدول منشورًا واحدًا' },
        ],
        reply: 'متجدول يوم الاتنين الساعة 9:00 على صفحة Rakeeza، وبيبدأ بتلات تحديثات الأسبوع ده.',
        posts: [{ net: 'linkedin-page', name: 'Rakeeza', text: 'أسبوع Rakeeza: ثلاثة تحديثات…', when: 'الاثنين 09:00' }],
      },
      ask: {
        prompt: 'احفظ مسودة على ثريدز عن ويبينار يوم الخميس، ومتجدولهاش لسه.',
        reply: 'اتحفظت مسودة ليوم الخميس على ثريدز. هتلاقيها في تقويم tidlly تراجعها.',
        nets: ['threads'],
      },
      alsoTry: ['اعرض قنواتي في tidlly', 'إيه اللي متجدول الأسبوع الجاي؟', 'انشر الملخص على فيسبوك كمان'],
      compare: {
        title: 'تسجيل الدخول أم المفتاح البرمجي: أيهما أستخدم؟',
        sub: 'كلاهما يصل إلى أدوات tidlly نفسها، ومن نموذج Add a custom connector نفسه. تسجيل الدخول لا يترك مفتاحًا تحفظه.',
        head: ['الطريقة', 'تسجيل الدخول (OAuth)', 'مفتاح برمجي'],
        rows: [
          ['العنوان', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['ما تملؤه', 'خانة Name، وخانة Type بقيمة Remote HTTPS، وخانة Server URL. وتبقى خانة OAuth Client ID فارغة', 'خانة Name، وخانة Type بقيمة Remote HTTPS، وخانة Server URL، ثم ترويسة Authorization تحت HTTP headers'],
          ['أين يُحفظ السر', 'لا مفتاح: توافق على Grok Bot في نافذة tidlly', 'في ترويسات HTTP الخاصة بالموصِّل'],
          ['كيف توقفه', 'ألغِ Grok Bot من الإعدادات، التطبيقات المعتمدة', 'جدّد المفتاح من الإعدادات، API وMCP'],
        ],
        note: 'التطبيق المربوط يشمل حسابك كله: يستطيع كل Bot تشغّله أن يستخدمه. وفي الفرق تحدد سياسة الموصِّلات لدى الفريق هل يُسمح بالخادم.',
      },
      prompts: [
        { tag: 'ملخص أسبوعي', nets: ['linkedin-page'], title: 'انشر ملخص الأسبوع', text: 'اكتب ملخص تحديثات المنتج الأسبوع ده بوست لينكدإن لصفحة الشركة وجدوله يوم الاتنين الساعة 9.', lang: 'ar' },
        { tag: 'راجع الأسبوع', nets: ['facebook', 'instagram'], title: 'اعرف ما سيُنشر', text: 'اعرضلي كل اللي متجدول على فيسبوك وإنستغرام الأسبوع الجاي، يوم بيوم.', lang: 'ar' },
        { tag: 'مسودة أولًا', nets: ['threads'], title: 'احفظ مسودة للمراجعة', text: 'احفظ مسودة على ثريدز عن ويبينار يوم الخميس، ومتجدولهاش لسه.', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['facebook'], title: 'اكتب بالإنجليزية', text: 'Write a Facebook post about this week’s digest and schedule it for Sunday at 10:00.', lang: 'en' },
      ],
      versus: {
        title: 'Grok Bot أم Grok Build أم dot من OpenAI؟',
        sub: 'Grok Bot وGrok Build كلاهما من xAI. هذه الصفحة عن Grok Bot، الوكيل الدائم العمل.',
        items: [
          { name: 'Grok Bot', body: 'وكيل xAI الدائم العمل، ويعمل على حاسوب سحابي خاص به. تصل إليه من تطبيق سطح المكتب أو الجوال أو Slack أو Microsoft Teams أو X، وتضيف إليه tidlly كموصِّل مخصّص.', href: 'self' },
          { name: 'Grok Build', body: 'وكيل البرمجة من xAI، ويعمل في الطرفية بالأمر grok، وتطبيقه لسطح المكتب هو Cursor سابقًا. يتصل بـ tidlly كخادم MCP بعيد.', href: 'grok-build' },
          { name: 'OpenAI dots', body: 'وكيل OpenAI الدائم العمل داخل ChatGPT. لا تذكر OpenAI هل يستطيع الـdot استخدام إضافة MCP مخصّصة، ولذلك تعرض صفحته أين وصلت الأمور.', href: 'openai-dots' },
        ],
      },
      notes: [
        'يأتي Grok Bot مع خطط Premium وSuper وUltra في The X Subscription، لا مع Plus. وتتيحه أيضًا خطط Grok Build المدفوعة القديمة، وخطط Teams ذاتية الخدمة، واشتراكات SuperGrok أو X Premium+‎ المرتبطة.',
        'نموذج الموصِّل المخصّص موجود في تطبيق سطح المكتب. ويستطيع الـBot أيضًا إضافة خادم MCP بعنوانه إن طلبت منه ذلك في المحادثة.',
        'في الفرق يرث Grok Bot سياسة الموصِّلات لدى الفريق. يظهر الخادم المحظور بعبارة Disabled by team admin، وتستطيع فرق Enterprise استخدام قائمة سماح لخوادم MCP.',
        'التطبيق المربوط يشمل حسابك كله: يستطيع كل Bot تشغّله أن يستخدمه.',
        'يذكر توثيق xAI أن OAuth Client ID اختيارية وأن التسجيل الديناميكي للعملاء مدعوم، ويسمّي خانة HTTP headers دون أن يعرض شكلها. ورسائل تسجيل الدخول في الخطوة الخامسة هي التي يصفها للتطبيقات المأخوذة من القائمة.',
      ],
      trouble: [
        'يظهر على tidlly عبارة Needs auth: افتحه واختر Authenticate وأكمل تسجيل الدخول في المتصفح.',
        'يظهر على tidlly عبارة Disabled by team admin: سياسة الموصِّلات لدى فريقك تحظر الخادم. اطلب من مسؤول الفريق السماح به.',
        'مع المفتاح: يجب أن تكون قيمة ترويسة Authorization كلمة Bearer ثم مسافة ثم المفتاح، وألا يكون المفتاح قد جُدِّد.',
        'لا يرى Grok Bot أي قنوات: اربط حساباتك الاجتماعية في tidlly أولًا، ثم اطلب منه عرض قنواتك.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـGrok Bot؟',
          content: 'في تطبيق Grok Bot لسطح المكتب افتح Connect apps واختر Add a custom connector. اكتب اسمًا في Name، واختر Remote HTTPS في Type، وأدخل ‎{api}/mcp-oauth-dynamic في خانة Server URL، ثم اختر Add plugin. بعدها أكمل تسجيل الدخول إلى tidlly في المتصفح حين يطلب Grok Bot.',
        },
        {
          title: 'أي الخطط تشمل Grok Bot؟',
          content: 'يذكر توثيق xAI أن Grok Bot يأتي مع خطط Premium وSuper وUltra في The X Subscription، وأن خطة Plus لا تشمله. وتتيحه أيضًا خطط Grok Build المدفوعة القديمة، وخطط Teams ذاتية الخدمة، واشتراكات SuperGrok أو X Premium+‎ المرتبطة.',
        },
        {
          title: 'تسجيل الدخول أم المفتاح البرمجي: أيهما أستخدم؟',
          content: 'تسجيل الدخول أبسط ولا مفتاح تحفظه. وتقبل موصِّلات Grok Bot المخصّصة ترويسات HTTP مخصّصة أيضًا، فتستطيع استخدام ‎{api}/mcp مع ترويسة Authorization تحمل مفتاحك البرمجي في tidlly.',
        },
        {
          title: 'هل أضيف tidlly إلى كل Bot؟',
          content: 'لا. التطبيق المربوط يشمل حسابك كله، فيستطيع كل Bot تشغّله أن يستخدمه. وفي المحادثة اكتب @ لإرفاق tidlly بمهمة.',
        },
      ],
    },
    'kimi-code': {
      title: 'Kimi Code MCP: جدولة منشورات لينكدإن | tidlly',
      description: 'أضف tidlly إلى Kimi Code في الملف ‎~/.kimi-code/mcp.json، بمفتاح برمجي يُقرأ من بيئتك أو بتسجيل الدخول من المتصفح، وجدول منشورات عمّا تطلقه.',
      h1: 'جدولة منشورات لينكدإن والشبكات الاجتماعية مع Kimi Code',
      bullets: ['مدخل واحد في الملف ‎~/.kimi-code/mcp.json', 'مفتاح برمجي يُقرأ من بيئتك، أو تسجيل دخول بالأمر ‎/mcp-config login', 'حوّل سجل التغييرات أو إصدارًا جديدًا إلى منشورات دون أن تغادر الطرفية'],
      blurb: 'مدخل واحد في mcp.json',
      methods: {
        key: {
          label: 'مفتاح برمجي',
          how: 'مفتاح يُقرأ من بيئتك',
          steps: [
            'أنشئ مفتاحًا برمجيًا من صفحة API وMCP في إعدادات tidlly، وأضف المدخل الظاهر أعلاه إلى الملف ‎~/.kimi-code/mcp.json. يحدد bearerTokenEnvVar اسم متغيّر البيئة الذي يحمل المفتاح.',
            'اضبط المتغيّر في الطرفية التي تشغّل منها Kimi Code بالأمر export TADWEEN_API_KEY=<your-api-key>‎، ثم شغّل kimi لبدء جلسة جديدة.',
            'شغّل ‎/mcp لتتأكد أن tadween متصل.',
          ],
        },
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'بتسجيل الدخول من المتصفح بدلًا من ذلك',
          steps: [
            'أضف tidlly إلى ملف الإعداد على مستوى المستخدم ‎~/.kimi-code/mcp.json، أو شغّل ‎/mcp-config في Kimi Code لإضافته تفاعليًا. المدخل الذي فيه url وليس فيه transport هو خادم HTTP:',
            'ابدأ جلسة Kimi Code جديدة، ثم وافق في المتصفح:',
            'شغّل ‎/mcp لتتأكد أن tadween متصل.',
          ],
        },
      },
      connect: {
        title: 'أضف tidlly إلى mcp.json',
        body: 'أضف هذا إلى ‎~/.kimi-code/mcp.json، واضبط TADWEEN_API_KEY في الطرفية، وابدأ جلسة Kimi Code جديدة. لا يُكتب في الملف سوى اسم المتغيّر، لا المفتاح نفسه.',
      },
      demo: {
        lang: 'ar',
        prompt: 'اقرا CHANGELOG.md واكتب بوست لينكدإن عن إصدار 3.1 لصفحة Daftar وجدوله يوم التلات الساعة 10.',
        tools: [
          { tool: 'integrationList', label: 'وجد Daftar على لينكدإن' },
          { tool: 'integrationSchedulePostTool', label: 'جدول منشورًا واحدًا' },
        ],
        reply: 'متجدول يوم التلات الساعة 10:00 على صفحة Daftar، وفيه أهم 3 تغييرات في 3.1.',
        posts: [{ net: 'linkedin-page', name: 'Daftar', text: 'نزل إصدار 3.1: فواتير بلا إنترنت…', when: 'الثلاثاء 10:00' }],
      },
      ask: {
        prompt: 'لخّص اللي اتغير من آخر tag في بوست على ثريدز واحفظه مسودة.',
        reply: 'اتحفظ مسودة على ثريدز. هتلاقيه في تقويم tidlly تراجعه.',
        nets: ['threads'],
      },
      alsoTry: ['اعرض قنواتي في tidlly', 'إيه اللي متجدول الأسبوع ده؟', 'حوّل ملاحظات الإصدار لبوست'],
      compare: {
        title: 'المفتاح البرمجي أم تسجيل الدخول: أيهما أستخدم؟',
        sub: 'كلاهما يصل إلى أدوات tidlly نفسها. يشرح توثيق Kimi Code مدخل المفتاح كاملًا، ولذلك تبدأ به هذه الصفحة.',
        head: ['الطريقة', 'مفتاح برمجي', 'تسجيل الدخول (OAuth)'],
        rows: [
          ['العنوان', '{api}/mcp', '{api}/mcp-oauth-dynamic'],
          ['ما يُكتب في mcp.json', 'العنوان وbearerTokenEnvVar، أي اسم المتغيّر الذي يحمل المفتاح', 'العنوان فقط'],
          ['كيف توافق', 'اضبط TADWEEN_API_KEY في الطرفية التي تشغّل منها Kimi Code', 'شغّل ‎/mcp-config login tadween ووافق في المتصفح'],
          ['كيف توقفه', 'جدّد المفتاح من الإعدادات، API وMCP', 'ألغِ Kimi Code من الإعدادات، التطبيقات المعتمدة'],
        ],
        note: 'لا يذكر توثيق Kimi Code كيف يسجّل نفسه لدى الخادم في OAuth، وعنوان تسجيل الدخول في tidlly يعتمد على التسجيل الديناميكي للعملاء. فإن لم يكتمل ‎/mcp-config login فاستخدم المفتاح.',
      },
      prompts: [
        { tag: 'ملاحظات الإصدار', nets: ['linkedin-page'], title: 'حوّل إصدارًا إلى منشور', text: 'اقرا CHANGELOG.md واكتب بوست لينكدإن عن آخر إصدار لصفحة الشركة، وجدوله بكرة الساعة 9.', lang: 'ar' },
        { tag: 'من آخر tag', nets: ['threads'], title: 'لخّص ما تغيّر', text: 'لخّص اللي اتغير من آخر tag في بوست على ثريدز واحفظه مسودة.', lang: 'ar' },
        { tag: 'راجع الأسبوع', nets: ['linkedin-page', 'facebook'], title: 'اعرف ما هو مجدول', text: 'إيه اللي متجدول على صفحتنا في لينكدإن وعلى فيسبوك الأسبوع ده؟', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['linkedin'], title: 'اكتب بالإنجليزية', text: 'Read CHANGELOG.md and write a LinkedIn post about the new release. Save it as a draft.', lang: 'en' },
      ],
      versus: {
        title: 'Kimi Code أم Claude Code أم Cursor؟',
        sub: 'ثلاثة وكلاء برمجة يستطيعون النشر على tidlly وأنت تعمل. هذه الصفحة عن Kimi Code، من Moonshot AI.',
        items: [
          { name: 'Kimi Code', body: 'وكيل البرمجة في الطرفية من Moonshot AI، واسمه Kimi Code CLI. أضف tidlly إلى ‎~/.kimi-code/mcp.json، بمفتاح يُقرأ من بيئتك أو بتسجيل الدخول من المتصفح.', href: 'self' },
          { name: 'Claude Code', body: 'وكيل البرمجة من Anthropic في الطرفية. أمر claude mcp add واحد يضيف tidlly، ثم تسجّل الدخول من ‎/mcp.', href: 'claude-code' },
          { name: 'Cursor', body: 'محرر كود بالذكاء الاصطناعي. أضف tidlly إلى mcp.json واطلب من وكيله داخل المحرر، بتسجيل الدخول أو بمفتاح برمجي.', href: 'cursor' },
        ],
      },
      notes: [
        'يحتاج Kimi Code عضوية Kimi من فئة Plus أو أعلى (فئة Go لا تشمل حصة برمجة)، أو مفتاح Kimi Platform تختاره عند ‎/login.',
        'بدل bearerTokenEnvVar يمكن أن يحمل المدخل حقل headers وفيه ترويسة Authorization قيمتها كلمة Bearer يليها المفتاح، وعندها يُكتب المفتاح في الملف.',
        'تعديل mcp.json لا يسري إلا على الجلسات التي تبدأ بعده.',
        'ملف ‎.kimi-code/mcp.json على مستوى المشروع لا يُفعَّل إلا في مساحات العمل الموثوقة.',
      ],
      trouble: [
        'tadween لا يظهر تحت ‎/mcp: يُقرأ mcp.json عند بدء الجلسة، فابدأ جلسة جديدة.',
        'مع المفتاح: يجب أن يكون TADWEEN_API_KEY مضبوطًا في الطرفية التي تشغّل منها Kimi Code، وألا يكون المفتاح قد جُدِّد.',
        'تسجيل الدخول من المتصفح لا يكتمل: استخدم طريقة المفتاح. لا يذكر توثيق Kimi Code كيف يسجّل نفسه لدى الخادم في OAuth.',
        'لا يرى Kimi Code أي قنوات: اربط حساباتك الاجتماعية في tidlly أولًا، ثم اطلب منه عرض قنواتك.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـKimi Code؟',
          content: 'أضف مدخلًا باسم tadween إلى ‎~/.kimi-code/mcp.json فيه url بقيمة ‎{api}/mcp وbearerTokenEnvVar بقيمة TADWEEN_API_KEY. اضبط هذا المتغيّر على مفتاحك البرمجي في الطرفية التي تشغّل منها Kimi Code، وابدأ جلسة جديدة، ثم شغّل ‎/mcp لتتأكد أن tadween متصل.',
        },
        {
          title: 'لماذا تبدأ هذه الصفحة بالمفتاح البرمجي؟',
          content: 'يشرح توثيق Kimi Code مدخل المفتاح كاملًا. ويوثّق أيضًا تسجيل الدخول عبر OAuth بالأمر ‎/mcp-config login، لكنه لا يذكر كيف يسجّل Kimi Code نفسه لدى الخادم. المتوقع أن يعمل عنوان تسجيل الدخول في tidlly، غير أن توثيق Moonshot AI لا يؤكد ذلك، فجاء المفتاح أولًا.',
        },
        {
          title: 'هل أستطيع إبقاء المفتاح خارج mcp.json؟',
          content: 'نعم. مع bearerTokenEnvVar لا يحمل الملف سوى اسم المتغيّر، ويقرأ Kimi Code المفتاح من بيئتك. ومع تسجيل الدخول من المتصفح لا مفتاح إطلاقًا.',
        },
        {
          title: 'هل يعمل هذا في تطبيق Kimi؟',
          content: 'هذه الخطوات خاصة بـKimi Code. يستطيع Plugin Builder في Kimi Work، ضمن تطبيق Kimi، تحويل خادم MCP إلى إضافة شخصية من طلب في المحادثة، لكن Moonshot AI لا توثّق له خطوات دقيقة ولا صيغة لبيانات الاعتماد.',
        },
      ],
    },
    'deepseek-harness': {
      title: 'DeepSeek Harness MCP: جدولة منشورات التواصل | tidlly',
      description: 'أضف tidlly إلى DeepSeek Harness (dsh)‎ بملف تعديل واحد ومفتاح برمجي، ثم جدول منشوراتك من جلسة. معاينة للمطوّرين، وبالمفتاح فقط.',
      h1: 'جدولة منشورات التواصل الاجتماعي مع DeepSeek Harness',
      bullets: ['ملف تعديل واحد يضيف tidlly كخادم MCP بعيد', 'معاينة للمطوّرين: تحذّر DeepSeek من أن الإعداد قد يتغير', 'بالمفتاح البرمجي فقط: لا تسجيل دخول لخادم تضيفه بنفسك'],
      blurb: 'ملف تعديل واحد ومفتاح برمجي (معاينة للمطوّرين)',
      methods: {
        key: {
          label: 'مفتاح برمجي',
          how: 'ملف تعديل، ومفتاحك في البيئة',
          steps: [
            'أنشئ مفتاحًا برمجيًا من صفحة API وMCP في إعدادات tidlly. واحفظ ملف التعديل الظاهر أعلاه باسم tadween.cordis.yml. يضيف الملف مدخل عميل MCP واحدًا لخادم بعيد يعمل عبر Streamable HTTP.',
            'ضع مفتاحك في البيئة بالأمر export TADWEEN_API_KEY=<your-api-key>‎، ثم شغّل واجهة DSH على الويب مع ملف التعديل بالأمر npx @deepseek-ai/dsh web --patch "$PWD/tadween.cordis.yml"‎.',
            'انتظر حتى تظهر الأدوات التي تبدأ بـ‎mcp__tadween__‎ ثم استخدمها في جلسة. ولإبقاء الخادم بين مرات التشغيل، ادمج التعديل في ‎$DSH_HOME/cordis.patch.yml ليبقى في كل ملفات التعريف، أو في ‎$DSH_HOME/profiles/<name>/cordis.patch.yml ليبقى في ملف تعريف واحد.',
          ],
        },
      },
      connect: {
        title: 'أضف tidlly بملف تعديل واحد',
        body: 'احفظ هذا باسم tadween.cordis.yml، واضبط TADWEEN_API_KEY في الطرفية، وشغّل واجهة DSH على الويب مع الخيار ‎--patch. يُقرأ المفتاح من بيئتك، فلا يُكتب في الملف أبدًا.',
      },
      demo: {
        lang: 'ar',
        prompt: 'اكتب بوست لينكدإن عن الإصدار مفتوح المصدر بتاعنا لصفحة Mada Labs وجدوله يوم الأربع الساعة 9.',
        tools: [
          { tool: 'integrationList', label: 'وجد Mada Labs على لينكدإن' },
          { tool: 'integrationSchedulePostTool', label: 'جدول منشورًا واحدًا' },
        ],
        reply: 'متجدول يوم الأربع الساعة 9:00 على صفحة Mada Labs.',
        posts: [{ net: 'linkedin-page', name: 'Mada Labs', text: 'أداتنا لتقطيع النصوص صارت مفتوحة المصدر…', when: 'الأربعاء 09:00' }],
      },
      ask: {
        prompt: 'إيه اللي متجدول على صفحتنا في لينكدإن الأسبوع ده؟',
        reply: 'منشور واحد: الأربع الساعة 9:00 عن الإصدار مفتوح المصدر. تحب أكتبلك مسودة ليوم الجمعة كمان؟',
        nets: ['linkedin-page'],
      },
      alsoTry: ['اعرض قنواتي في tidlly', 'احفظه مسودة بدل الجدولة', 'جدول نفس البوست على ثريدز'],
      compare: {
        title: 'أين يوضع ملف التعديل؟',
        sub: 'يقبل DeepSeek Harness التعديل نفسه في ثلاثة مواضع. جرّبه لتشغيل واحد أولًا، ثم أبقِه بعد أن يعمل.',
        head: ['النطاق', 'أين يوضع التعديل', 'كم يبقى'],
        rows: [
          ['تشغيل واحد', 'الملف tadween.cordis.yml، ويُمرَّر بالخيار ‎--patch عند تشغيل dsh web', 'ذلك التشغيل فقط'],
          ['كل ملفات التعريف', '‎$DSH_HOME/cordis.patch.yml', 'بين مرات التشغيل، لكل ملف تعريف'],
          ['ملف تعريف واحد', '‎$DSH_HOME/profiles/<name>/cordis.patch.yml', 'بين مرات التشغيل، لذلك الملف'],
        ],
        note: 'تستخدم هذه الخطوات مشغّل dsh web من الطرفية. ولا يؤكد توثيق DeepSeek هل يقرأ تطبيق سطح المكتب ملف التعديل نفسه من المجلد الرئيسي لـDSH.',
      },
      prompts: [
        { tag: 'إصدار', nets: ['linkedin-page'], title: 'أعلن عن إصدار', text: 'اكتب بوست لينكدإن عن الإصدار مفتوح المصدر بتاعنا لصفحة الشركة وجدوله يوم الأربع الساعة 9.', lang: 'ar' },
        { tag: 'راجع الأسبوع', nets: ['linkedin-page', 'threads'], title: 'اعرف ما هو مجدول', text: 'إيه اللي متجدول على صفحتنا في لينكدإن وعلى ثريدز الأسبوع ده؟', lang: 'ar' },
        { tag: 'مسودة أولًا', nets: ['facebook'], title: 'احفظ مسودة للمراجعة', text: 'احفظ مسودة على فيسبوك عن لقاء المجتمع يوم السبت، ومتجدولهاش لسه.', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['threads'], title: 'اكتب بالإنجليزية', text: 'Write a Threads post about the new release and save it as a draft for Thursday.', lang: 'en' },
      ],
      versus: {
        title: 'DeepSeek Harness أم Kimi Code أم Claude Code؟',
        sub: 'ثلاث أدوات تشغّلها بنفسك وتأخذ خادم MCP بعيدًا من ملف أو أمر. هذه الصفحة عن DeepSeek Harness.',
        items: [
          { name: 'DeepSeek Harness', body: 'منصة الوكلاء مفتوحة المصدر من DeepSeek (dsh)‎، تطبيق لسطح المكتب وواجهة ويب محلية في مرحلة معاينة للمطوّرين. أضف tidlly بملف تعديل ومفتاح برمجي. وليست تطبيق محادثة DeepSeek.', href: 'self' },
          { name: 'Kimi Code', body: 'وكيل البرمجة في الطرفية من Moonshot AI. أضف tidlly إلى ‎~/.kimi-code/mcp.json، بمفتاح يُقرأ من بيئتك أو بتسجيل الدخول من المتصفح.', href: 'kimi-code' },
          { name: 'Claude Code', body: 'وكيل البرمجة من Anthropic في الطرفية. أمر claude mcp add واحد يضيف tidlly، بتسجيل الدخول أو بمفتاح برمجي.', href: 'claude-code' },
        ],
      },
      notes: [
        'DeepSeek Harness في مرحلة معاينة للمطوّرين. تحذّر DeepSeek من تغييرات تكسر التوافق، فقد يتغير هذا الإعداد.',
        'بالمفتاح البرمجي فقط. لا يتيح DeepSeek Harness تسجيل الدخول عبر OAuth إلا للخوادم التي تسجّلها الإضافات، أو من تبويب Connectors التجريبي الذي تتركه ملفات التعريف المرفقة معطّلًا. فلا شاشة في المتصفح توافق منها على خادم تضيفه بنفسك.',
        'يحتاج DSH نفسه مفتاح DeepSeek برمجيًا، تدخله من Settings → Models.',
        'هذه الصفحة ليست عن تطبيق محادثة DeepSeek (chat.deepseek.com وتطبيقات الجوال). لم نجد في توثيق DeepSeek طريقة لإضافة خادم MCP مخصّص إلى تطبيق المحادثة.',
      ],
      trouble: [
        'لا تظهر الأدوات التي تبدأ بـ‎mcp__tadween__‎: تأكد أن TADWEEN_API_KEY مضبوط في الطرفية التي شغّلت منها npx، وأن الخيار ‎--patch يحمل المسار الكامل إلى tadween.cordis.yml.',
        'توقفت الأدوات عن العمل: ربما جُدِّد مفتاحك. اضبط المفتاح الجديد وشغّل dsh web من جديد.',
        'رُفض الإعداد: DeepSeek Harness في مرحلة معاينة للمطوّرين، فراجع توثيق DeepSeek المرتبط أعلاه للصيغة الحالية.',
        'لا يرى DeepSeek Harness أي قنوات: اربط حساباتك الاجتماعية في tidlly أولًا، ثم اطلب منه عرض قنواتك.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـDeepSeek Harness؟',
          content: 'احفظ ملف التعديل الظاهر في هذه الصفحة باسم tadween.cordis.yml: يضيف مدخل عميل MCP فيه transport بقيمة streamable-http وurl بقيمة ‎{api}/mcp وترويسة Authorization. اضبط TADWEEN_API_KEY على مفتاحك البرمجي في tidlly، ثم شغّل واجهة الويب بالأمر npx @deepseek-ai/dsh web --patch يليه مسار الملف.',
        },
        {
          title: 'هل أستطيع تسجيل الدخول بدل المفتاح البرمجي؟',
          content: 'لا. يذكر توثيق DeepSeek أنه لا شاشة في المتصفح توافق منها على خادم تضيفه بنفسك: يعمل تسجيل الدخول عبر OAuth للخوادم التي تسجّلها الإضافات فقط، أو من تبويب Connectors التجريبي الذي تتركه ملفات التعريف المرفقة معطّلًا. ولذلك يتصل tidlly بمفتاح برمجي.',
        },
        {
          title: 'هل DeepSeek Harness جاهز للاستخدام اليومي؟',
          content: 'تصفه DeepSeek بأنه معاينة للمطوّرين تتطور بسرعة، وتحذّر من تغييرات تكسر التوافق. ملف التعديل في هذه الصفحة يتبع توثيق DeepSeek كما كان في التاريخ المذكور أسفل الصفحة، وقد يحتاج إلى تعديل لاحقًا.',
        },
        {
          title: 'هل يعمل هذا مع تطبيق محادثة DeepSeek؟',
          content: 'لا. هذه الصفحة عن DeepSeek Harness، منصة الوكلاء مفتوحة المصدر. لم نجد في توثيق DeepSeek طريقة لإضافة خادم MCP مخصّص إلى تطبيق المحادثة على chat.deepseek.com ولا إلى تطبيقات الجوال.',
        },
        {
          title: 'كيف أُبقي tidlly بين مرات التشغيل؟',
          content: 'ادمج التعديل في ‎$DSH_HOME/cordis.patch.yml ليكون في كل ملفات التعريف، أو في ‎$DSH_HOME/profiles/<name>/cordis.patch.yml لملف تعريف واحد.',
        },
      ],
    },
    'claude-code': {
      title: 'Claude Code MCP: جدولة منشورات لينكدإن | tidlly',
      description: 'اربط tidlly بـClaude Code بأمر واحد، بتسجيل الدخول أو بمفتاح برمجي، وجدول منشورات لينكدإن من الطرفية: سجل التغييرات والإطلاقات وملاحظات الإصدار.',
      h1: 'جدولة منشورات لينكدإن والشبكات الاجتماعية مع Claude Code',
      bullets: ['أمر واحد يضيف tidlly إلى Claude Code', 'سجّل الدخول من ‎/mcp، أو مرّر مفتاحًا برمجيًا في ترويسة', 'حوّل سجل التغييرات أو ملف README أو إصدارًا جديدًا إلى منشورات دون أن تغادر الطرفية'],
      blurb: 'أمر واحد في الطرفية',
      methods: {
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'أضف الخادم ثم سجّل الدخول',
          steps: [
            'شغّل الأمر الظاهر أعلاه في الطرفية. أضف ‎--scope user لاستخدام tidlly في كل مشروع.',
            'شغّل Claude Code واكتب ‎/mcp لفتح لوحة MCP.',
            'اختر tadween من القائمة واضغط Enter ثم اختر Authenticate. يُفتح المتصفح، فسجّل الدخول إلى tidlly ووافق.',
            'أو سجّل الدخول من الطرفية بدل لوحة ‎/mcp بالأمر claude mcp login tadween.',
          ],
        },
        key: {
          label: 'مفتاح برمجي',
          how: 'أضف الخادم بمفتاحك',
          steps: [
            'انسخ مفتاحك من صفحة API وMCP في إعدادات tidlly وشغّل هذا في الطرفية، مع وضع المفتاح مكان ‎<your-api-key>:',
            'شغّل Claude Code واكتب ‎/mcp لتتأكد أن tadween متصل.',
          ],
        },
      },
      connect: {
        title: 'أضف tidlly بأمر واحد',
        body: 'شغّل هذا في الطرفية. ثم شغّل Claude Code واكتب ‎/mcp واختر Authenticate لتسجّل الدخول إلى tidlly.',
      },
      demo: {
        lang: 'ar',
        prompt: 'اقرا CHANGELOG.md واكتب بوست لينكدإن عن إصدار 2.4 لصفحة Rakeeza وجدوله بكرة الساعة 9.',
        tools: [
          { tool: 'integrationList', label: 'وجد Rakeeza على لينكدإن' },
          { tool: 'integrationSchedulePostTool', label: 'جدول منشورًا واحدًا' },
        ],
        reply: 'متجدول بكرة الساعة 9:00، وفيه أهم 3 تغييرات في 2.4.',
        posts: [{ net: 'linkedin-page', name: 'Rakeeza', text: 'نزل إصدار 2.4: تصدير بلغتين…', when: 'السبت 09:00' }],
      },
      ask: {
        prompt: 'اكتب بوست لينكدإن من آخر خمس commits واحفظه مسودة.',
        reply: 'اتحفظ مسودة على صفحتكم في لينكدإن. هتلاقيه في تقويم tidlly تراجعه.',
        nets: ['linkedin-page'],
      },
      alsoTry: ['اعرض قنواتي في tidlly', 'إيه اللي متجدول الأسبوع ده؟', 'حوّل README.md لبوست إطلاق'],
      compare: {
        title: 'تسجيل الدخول أم المفتاح البرمجي: أيهما أستخدم؟',
        sub: 'كلاهما يصل إلى أدوات tidlly نفسها. تسجيل الدخول لا يترك مفتاحًا تحفظه، والمفتاح يناسب السكربتات وCI حيث لا يمكن فتح متصفح.',
        head: ['الطريقة', 'تسجيل الدخول (OAuth)', 'مفتاح برمجي'],
        rows: [
          ['العنوان', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['ما تشغّله', 'claude mcp add ثم Authenticate من ‎/mcp، أو claude mcp login tadween', 'claude mcp add مع ترويسة Authorization'],
          ['أين يُحفظ السر', 'لا مفتاح: توافق على Claude Code في نافذة tidlly', 'في الترويسة التي تمرّرها في سطر الأوامر'],
          ['كيف توقفه', 'ألغِ Claude Code من الإعدادات، التطبيقات المعتمدة', 'جدّد المفتاح من الإعدادات، API وMCP'],
        ],
        note: 'عند التشغيل بالأمر claude -p لا توجد لوحة ‎/mcp، فسجّل الدخول أولًا في جلسة تفاعلية أو بالأمر claude mcp login tadween.',
      },
      prompts: [
        { tag: 'من الـcommits', nets: ['linkedin'], title: 'حوّل الـcommits إلى منشور', text: 'اكتب بوست لينكدإن من آخر خمس commits واحفظه مسودة.', lang: 'ar' },
        { tag: 'إطلاق', nets: ['linkedin-page', 'threads'], title: 'حوّل README إلى منشور إطلاق', text: 'حوّل README.md لبوست إطلاق على صفحتنا في لينكدإن وبوست قصير على ثريدز، الاتنين بكرة الساعة 9.', lang: 'ar' },
        { tag: 'راجع الأسبوع', nets: ['linkedin-page'], title: 'اعرف ما هو مجدول', text: 'إيه اللي متجدول على صفحتنا في لينكدإن الأسبوع ده؟', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['linkedin'], title: 'اكتب بالإنجليزية', text: 'Read CHANGELOG.md and write a LinkedIn post about the new release.', lang: 'en' },
      ],
      versus: {
        title: 'Claude Code أم Claude أم Cursor؟',
        sub: 'Claude Code وClaude كلاهما من Anthropic. هذه الصفحة عن Claude Code، وكيل البرمجة في الطرفية.',
        items: [
          { name: 'Claude Code', body: 'وكيل البرمجة من Anthropic الذي يعمل في الطرفية. أمر واحد يضيف tidlly، بتسجيل الدخول أو بمفتاح برمجي.', href: 'self' },
          { name: 'Claude', body: 'مساعد المحادثة على claude.ai وClaude Desktop. أضف tidlly هناك كموصِّل مخصّص واطلب في المحادثة.', href: 'claude' },
          { name: 'Cursor', body: 'محرر كود بالذكاء الاصطناعي. أضف tidlly إلى mcp.json واطلب من وكيله داخل المحرر، بتسجيل الدخول أو بمفتاح برمجي.', href: 'cursor' },
        ],
      },
      notes: [
        'يحتاج Claude Code حساب Pro أو Max أو Ultra أو Team أو Enterprise أو Console. خطة claude.ai المجانية لا تشمله.',
        'يحفظ claude mcp add الخادم افتراضيًا لك وحدك في المشروع الحالي. أضف ‎--scope user لاستخدام tidlly في كل مشروع.',
        'قد تمنع سياسة MCP التي تديرها مؤسستك خادمًا تضيفه.',
        'أبقِ المفتاح خارج السكربتات والمستودعات المشتركة. واستخدم تسجيل الدخول على الأجهزة المشتركة.',
      ],
      trouble: [
        'tadween غير متصل: اكتب ‎/mcp واختر tadween ثم Authenticate، أو شغّل claude mcp login tadween.',
        'مع المفتاح: تأكد أن المفتاح بلا مسافات زائدة ولم يُجدَّد.',
        'لا يرى Claude Code أي قنوات: اربط حساباتك الاجتماعية في tidlly أولًا، ثم اطلب منه عرض قنواتك.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـClaude Code؟',
          content: 'شغّل claude mcp add --transport http tadween ‎{api}/mcp-oauth-dynamic في الطرفية. ثم شغّل Claude Code واكتب ‎/mcp واختر tadween ثم Authenticate، وسجّل الدخول إلى tidlly في المتصفح.',
        },
        {
          title: 'تسجيل الدخول أم المفتاح البرمجي: أيهما أستخدم؟',
          content: 'تسجيل الدخول أبسط ولا مفتاح تحفظه. استخدم المفتاح في السكربتات وCI حيث لا يمكن فتح متصفح، واحفظه كسرّ، لا في رابط.',
        },
        {
          title: 'هل أستطيع استخدامه في كل المشاريع؟',
          content: 'نعم. أضف ‎--scope user إلى أمر claude mcp add فيصبح tidlly متاحًا في كل مشاريعك.',
        },
        {
          title: 'الأدوات لا تظهر. ماذا أراجع؟',
          content: 'اكتب ‎/mcp في Claude Code وتأكد أن tadween متصل. إن لم يكن، فاختر Authenticate من جديد، أو تأكد أن المفتاح بلا مسافات زائدة ولم يُجدَّد.',
        },
      ],
    },
    openclaw: {
      title: 'OpenClaw MCP: جدولة منشورات التواصل من وكيلك | tidlly',
      description: 'أضف tidlly إلى OpenClaw Gateway الذي تستضيفه بنفسك كخادم MCP عبر Streamable HTTP، بتسجيل الدخول أو بمفتاح برمجي، ثم راسل وكيلك ليجدول منشوراتك.',
      h1: 'جدولة منشورات التواصل الاجتماعي مع OpenClaw',
      bullets: ['أمر واحد يحفظ tidlly على OpenClaw Gateway لديك', 'سجّل الدخول بالأمر openclaw mcp login، أو أرسل مفتاحًا برمجيًا في ترويسة', 'راسل وكيلك من تطبيق المحادثة الذي تستخدمه، فيجدول المنشور'],
      blurb: 'أمر واحد على الـGateway لديك',
      methods: {
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'احفظ الخادم ثم سجّل الدخول',
          steps: [
            'على الجهاز الذي يشغّل OpenClaw Gateway، شغّل الأمر الظاهر أعلاه. يحفظ tidlly كخادم Streamable HTTP يسجّل الدخول عبر OAuth.',
            'والـGateway يعمل، شغّل openclaw mcp login tadween. يطبع OpenClaw رابط تسجيل الدخول؛ افتحه وسجّل الدخول إلى tidlly ووافق حتى تظهر عبارة You’re connected.',
            'شغّل openclaw mcp doctor tadween --probe لتتأكد أن الخادم يتصل ويعرض أدواته.',
            'أرسل إلى وكيلك رسالة جديدة. لا حاجة إلى إعادة تشغيل الـGateway بعد تسجيل الدخول.',
          ],
        },
        key: {
          label: 'مفتاح برمجي',
          how: 'احفظ الخادم بمفتاحك',
          steps: [
            'انسخ مفتاحك من صفحة API وMCP في إعدادات tidlly وشغّل هذا على جهاز الـGateway، مع وضع المفتاح مكان ‎<your-api-key>. يحفظ tidlly كخادم Streamable HTTP مع ترويسة Authorization:',
            'تأكد أن الخادم يتصل ويعرض أدواته:',
          ],
        },
      },
      connect: {
        title: 'احفظ tidlly على الـGateway',
        body: 'شغّل هذا على الجهاز الذي يشغّل OpenClaw Gateway. ثم شغّل openclaw mcp login tadween وافتح رابط تسجيل الدخول الذي يطبعه.',
      },
      demo: {
        lang: 'ar',
        prompt: 'اكتب ملخص الأسبوع لصفحة Nile Studio على لينكدإن من ملاحظاتي وجدوله يوم الحد الساعة 9.',
        tools: [
          { tool: 'integrationList', label: 'وجد Nile Studio على لينكدإن' },
          { tool: 'integrationSchedulePostTool', label: 'جدول منشورًا واحدًا' },
        ],
        reply: 'متجدول يوم الحد الساعة 9:00، وفيه التلات حاجات اللي كتبتها الأسبوع ده.',
        posts: [{ net: 'linkedin-page', name: 'Nile Studio', text: 'هذا الأسبوع في Nile Studio: ثلاثة…', when: 'الأحد 09:00' }],
      },
      ask: {
        prompt: 'إيه اللي متجدول على قنواتنا الأسبوع ده؟ ابعت لي القائمة.',
        reply: 'أربع بوستات الأسبوع ده: اتنين على لينكدإن وواحد على فيسبوك وواحد على ثريدز. يوم الخميس فاضي لحد دلوقتي.',
        nets: ['linkedin-page', 'facebook', 'threads'],
      },
      alsoTry: ['اعرض قنواتي في tidlly', 'اكتب ملخص الجمعة واحفظه مسودة', 'إيه اللي هينزل بكرة؟'],
      compare: {
        title: 'تسجيل الدخول أم المفتاح البرمجي: أيهما أستخدم؟',
        sub: 'كلاهما يصل إلى أدوات tidlly نفسها. تسجيل الدخول لا يترك مفتاحًا في إعدادات OpenClaw، والمفتاح لا يحتاج إلى متصفح أصلًا.',
        head: ['الطريقة', 'تسجيل الدخول (OAuth)', 'مفتاح برمجي'],
        rows: [
          ['العنوان', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['ما تشغّله', 'openclaw mcp set مع "auth":"oauth" ثم openclaw mcp login tadween', 'openclaw mcp set مع ترويسة Authorization'],
          ['أين يُحفظ السر', 'لا مفتاح: توافق على OpenClaw في نافذة tidlly', 'في ترويسة الإدخال المحفوظ، أو في متغير بيئة يقرؤه الـGateway'],
          ['كيف توقفه', 'ألغِ OpenClaw من الإعدادات، التطبيقات المعتمدة', 'جدّد المفتاح من الإعدادات، API وMCP'],
        ],
        note: 'لا تجمع بين الطريقتين: يتجاهل OpenClaw ترويسة Authorization الثابتة ما دام auth يساوي "oauth".',
      },
      prompts: [
        { tag: 'ملخص أسبوعي', nets: ['linkedin-page'], title: 'ملخص كل أسبوع', text: 'كل يوم جمعة حوّل ملاحظاتي عن الأسبوع لبوست ملخص على صفحتنا في لينكدإن وجدوله يوم الحد الساعة 9.', lang: 'ar' },
        { tag: 'عند الحدث', nets: ['facebook', 'instagram'], title: 'انشر عندما يحدث شيء', text: 'لما أبعت لك صورة من المحل، اكتب لها كابشن واحفظها مسودة على فيسبوك وإنستغرام.', lang: 'ar' },
        { tag: 'راجع الأسبوع', nets: ['linkedin-page', 'threads'], title: 'اعرف ما هو مجدول', text: 'إيه اللي متجدول على قنواتنا الأسبوع ده؟ وقول لي أنهي أيام فاضية.', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['facebook'], title: 'اكتب بالإنجليزية', text: 'Every Thursday, write a Facebook post that sums up our week and save it as a draft for me to review.', lang: 'en' },
      ],
      versus: {
        title: 'OpenClaw أم Hermes Agent أم Rakazo؟',
        sub: 'الثلاثة وكلاء مفتوحو المصدر تستطيع تشغيلهم على جهازك أو خادمك. هذه الصفحة عن OpenClaw.',
        items: [
          { name: 'OpenClaw', body: 'مساعد يعمل طوال الوقت وتستضيفه بنفسك، يشتغل كـGateway على جهازك أو خادمك ويحادثك عبر تطبيقات المحادثة. أمر واحد يحفظ tidlly.', href: 'self' },
          { name: 'Hermes Agent', body: 'وكيل من Nous Research تستضيفه بنفسك، وتشغّله من الطرفية أو من تطبيق سطح المكتب أو من بوابة مراسلة. أمر hermes mcp add واحد يضيف tidlly.', href: 'hermes-agent' },
          { name: 'Rakazo', body: 'منصة بوتات تعمل طوال الوقت، مستضافة أو على خادمك. أضف tidlly من Connect apps كخادم MCP بعيد، دون طرفية.', href: 'rakazo' },
        ],
      },
      notes: [
        'OpenClaw تستضيفه بنفسك: أنت من يشغّل الـGateway، وهذه الأوامر تُنفَّذ على جهازه.',
        'أبقِ "transport":"streamable-http" في الإدخال. إذا خلا إدخال الرابط من transport استخدم OpenClaw بروتوكول SSE.',
        'يستطيع المسؤول تسجيل الدخول من واجهة التحكم (Control UI) بدل openclaw mcp login: من Settings → MCP ثم Sign in عند خادم tadween.',
        'تظهر أدوات MCP في نمطَي الأدوات (tool profiles) coding وmessaging، لا في نمط minimal.',
      ],
      trouble: [
        'الخادم لا يتصل: شغّل openclaw mcp doctor tadween --probe، وتأكد أن الإدخال يحتوي "transport":"streamable-http".',
        'يبدو أن المفتاح مُتجاهَل: تُتجاهَل ترويسة Authorization الثابتة ما دام auth يساوي "oauth". احفظ إدخال المفتاح دون auth.',
        'الوكيل لا يجد أدوات tidlly: تأكد أنه يستخدم نمط الأدوات coding أو messaging، لا minimal.',
        'لا يرى OpenClaw أي قنوات: اربط حساباتك الاجتماعية في tidlly أولًا، ثم اطلب منه عرض قنواتك.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـOpenClaw؟',
          content:
            'على جهاز الـGateway، شغّل openclaw mcp set tadween بالعنوان ‎{api}/mcp-oauth-dynamic مع "transport":"streamable-http" و"auth":"oauth" كما في هذه الصفحة. ثم شغّل openclaw mcp login tadween وافتح الرابط الذي يطبعه وسجّل الدخول إلى tidlly.',
        },
        {
          title: 'هل عليّ إعادة تشغيل الـGateway؟',
          content: 'لا. يقول توثيق OpenClaw إن إعادة تشغيل الـGateway غير لازمة بعد تسجيل الدخول. أرسل إلى وكيلك رسالة جديدة فيستخدم tidlly.',
        },
        {
          title: 'هل أستطيع إبقاء المفتاح خارج ملف الإعدادات؟',
          content: 'نعم. اجعل قيمة الترويسة "Bearer ${TADWEEN_API_KEY}" وعرّف المتغير TADWEEN_API_KEY لعملية الـGateway. والأمر openclaw mcp doctor ينبّه إلى المفاتيح المكتوبة نصًّا في الترويسات.',
        },
        {
          title: 'هل يستطيع كل شخص على الـGateway أن يدخل بحسابه في tidlly؟',
          content: 'يوثّق OpenClaw الحسابات لكل شخص (oauth.identity بقيمة "per-requester"). وهي تحتاج إلى ضبط gateway.publicOrigin على عنوان HTTPS العام للـGateway، وتسجيل الدخول من Settings → MCP يحتاج إلى اتصال بصلاحية مسؤول.',
        },
      ],
    },
    'hermes-agent': {
      title: 'Hermes Agent MCP: جدولة منشورات التواصل | tidlly',
      description: 'أضف tidlly إلى Hermes Agent بأمر hermes mcp add واحد، بتسجيل الدخول عبر OAuth أو بلصق مفتاح برمجي، واختر الأدوات التي يراها، ثم اطلب منه جدولة منشوراتك.',
      h1: 'جدولة منشورات التواصل الاجتماعي مع Hermes Agent',
      bullets: ['أمر hermes mcp add واحد على الجهاز الذي يشغّل Hermes', 'سجّل الدخول من المتصفح، أو الصق مفتاحًا برمجيًا كرمز bearer', 'اختر أدوات tidlly التي يراها الوكيل'],
      blurb: 'أمر واحد ثم اختر الأدوات',
      methods: {
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'أضف الخادم وسجّل الدخول',
          steps: [
            'على الجهاز الذي يشغّل Hermes، شغّل الأمر الظاهر أعلاه. يضيف tidlly مع OAuth عبر المتصفح، ويُجري Hermes تسجيل الدخول قبل أن يعرض الأدوات.',
            'وافق في نافذة المتصفح التي تُفتح. إن كان المتصفح على جهاز آخر، فافتح هناك رابط التفويض المطبوع، ثم الصق في الطرفية العنوان الذي ينتهي إليه المتصفح.',
            'اختر من القائمة أدوات tidlly التي يراها الوكيل. يحفظ Hermes الخادم في ‎~/.hermes/config.yaml.',
            'ابدأ جلسة جديدة، أو شغّل ‎/reload mcp في جلسة تعمل، ليُحمَّل الخادم.',
          ],
        },
        key: {
          label: 'مفتاح برمجي',
          how: 'أضف الخادم ثم الصق مفتاحك',
          steps: [
            'انسخ مفتاحك من صفحة API وMCP في إعدادات tidlly، ثم أضف الخادم دون OAuth:',
            'حين يسألك Hermes هل يحتاج الخادم إلى مصادقة، أجب بنعم (yes) والصق مفتاح tidlly كرمز bearer. يحفظه Hermes في ‎~/.hermes/.env باسم MCP_<NAME>_API_KEY، ولا يُبقي في config.yaml إلا إشارة ‎${VAR}.',
            'ابدأ جلسة جديدة، أو شغّل ‎/reload mcp، ليُحمَّل الخادم.',
          ],
        },
      },
      connect: {
        title: 'أضف tidlly بأمر واحد',
        body: 'شغّل هذا على الجهاز الذي يشغّل Hermes. يُفتح المتصفح، فسجّل الدخول إلى tidlly ووافق، ثم اختر الأدوات التي يراها Hermes.',
      },
      demo: {
        lang: 'ar',
        prompt: 'لخّص اللي نشرناه على صفحة Rakeeza الأسبوع ده وجدول بوست ملخص يوم الجمعة الساعة 5 العصر.',
        tools: [
          { tool: 'postsListTool', label: 'قرأ 5 منشورات من هذا الأسبوع' },
          { tool: 'integrationSchedulePostTool', label: 'جدول منشورًا واحدًا' },
        ],
        reply: 'متجدول يوم الجمعة الساعة 17:00، والملخص فيه الخمس بوستات بتوع الأسبوع.',
        posts: [{ net: 'linkedin-page', name: 'Rakeeza', text: 'هذا الأسبوع في Rakeeza: خمسة تحديثات…', when: 'الجمعة 17:00' }],
      },
      ask: {
        prompt: 'اكتب بوست ثريدز عن إصدار النهارده واحفظه مسودة.',
        reply: 'اتحفظ مسودة على ثريدز. هتلاقيه في تقويم tidlly تراجعه.',
        nets: ['threads'],
      },
      alsoTry: ['اعرض قنواتي في tidlly', 'إيه اللي متجدول الأسبوع ده؟', 'اكتب ملخص الجمعة واحفظه مسودة'],
      compare: {
        title: 'تسجيل الدخول أم المفتاح البرمجي: أيهما أستخدم؟',
        sub: 'كلاهما يصل إلى أدوات tidlly نفسها. تسجيل الدخول لا يترك مفتاحًا تحفظه، والمفتاح يناسب خادمًا لا يصل إليه متصفح.',
        head: ['الطريقة', 'تسجيل الدخول (OAuth)', 'مفتاح برمجي'],
        rows: [
          ['العنوان', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['ما تشغّله', 'hermes mcp add مع ‎--auth oauth ثم توافق في المتصفح', 'hermes mcp add ثم تلصق المفتاح حين يسأل Hermes'],
          ['أين يُحفظ السر', 'لا مفتاح: توافق على Hermes في نافذة tidlly', 'في ‎~/.hermes/.env، وفي config.yaml إشارة ‎${VAR} فقط'],
          ['كيف توقفه', 'ألغِ Hermes من الإعدادات، التطبيقات المعتمدة', 'جدّد المفتاح من الإعدادات، API وMCP'],
        ],
        note: 'يستمع تسجيل الدخول على منفذ محلي في الجهاز الذي يشغّل Hermes، فيجب أن يصل المتصفح الذي توافق منه إلى ذلك الجهاز، أو تلصق العنوان الأخير في الطرفية.',
      },
      prompts: [
        { tag: 'ملخص أسبوعي', nets: ['linkedin-page'], title: 'لخّص الأسبوع', text: 'اقرا اللي نشرناه الأسبوع ده وجدول بوست ملخص على صفحتنا في لينكدإن يوم الجمعة الساعة 5.', lang: 'ar' },
        { tag: 'إصدار', nets: ['threads', 'linkedin'], title: 'أعلن عن إصدار', text: 'إصدار 2.4 نزل. اكتب بوست قصير لثريدز ولينكدإن واحفظ الاتنين مسودة.', lang: 'ar' },
        { tag: 'راجع الأسبوع', nets: ['linkedin-page'], title: 'اعرف ما هو مجدول', text: 'إيه اللي متجدول على صفحتنا في لينكدإن الأسبوع ده؟', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['linkedin'], title: 'اكتب بالإنجليزية', text: 'Write a LinkedIn post that sums up what we published this week and save it as a draft.', lang: 'en' },
      ],
      versus: {
        title: 'Hermes Agent أم OpenClaw أم Paperclip؟',
        sub: 'الثلاثة مفتوحو المصدر ويعملون على جهازك أو خادمك. هذه الصفحة عن Hermes Agent.',
        items: [
          { name: 'Hermes Agent', body: 'وكيل من Nous Research يطوّر نفسه، تشغّله من الطرفية أو من تطبيق Hermes Desktop أو من بوابة مراسلة. أمر واحد يضيف tidlly.', href: 'self' },
          { name: 'OpenClaw', body: 'مساعد يعمل طوال الوقت كـGateway ويحادثك عبر تطبيقات المحادثة. أمر openclaw mcp set واحد يحفظ tidlly.', href: 'openclaw' },
          { name: 'Paperclip', body: 'لوحة تحكم لفريق من الوكلاء، وقد يعملون على Hermes. هناك أضف tidlly من صفحة Plugins، لا من إعدادات Hermes نفسه.', href: 'paperclip' },
        ],
      },
      notes: [
        'Hermes تستضيفه بنفسك: يعمل على جهازك أو خادمك، وهناك تُنفَّذ هذه الأوامر.',
        'يستمع عنوان رجوع OAuth (callback) على منفذ loopback محلي (من 27890 إلى 27894 في أول تسجيل دخول). على خادم بعيد استخدم hermes mcp login عبر تحويل المنافذ في SSH، أو الصق العنوان في الطرفية.',
        'مع بوابة مراسلة بلا واجهة، أضف الإدخال ثم شغّل hermes mcp login tadween من طرفية؛ فإعادة التحميل التلقائية داخل الجلسة تنتظر 30 ثانية فقط.',
        'أبقِ المفتاح خارج السكربتات والمستودعات المشتركة. يحفظه Hermes في ‎~/.hermes/.env، لا في config.yaml.',
      ],
      trouble: [
        'تسجيل الدخول لا يكتمل: يجب أن يصل المتصفح الذي توافق منه إلى الجهاز الذي يشغّل Hermes. افتح رابط التفويض المطبوع والصق في الطرفية العنوان الذي ينتهي إليه المتصفح.',
        'الأدوات لا تظهر: ابدأ جلسة جديدة، أو شغّل ‎/reload mcp في الجلسة الحالية.',
        'مع المفتاح: تأكد أن المفتاح بلا مسافات زائدة ولم يُجدَّد.',
        'لا يرى Hermes أي قنوات: اربط حساباتك الاجتماعية في tidlly أولًا، ثم اطلب منه عرض قنواتك.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـHermes Agent؟',
          content: 'شغّل hermes mcp add tadween --url ‎{api}/mcp-oauth-dynamic --auth oauth على الجهاز الذي يشغّل Hermes. وافق في المتصفح، واختر الأدوات من القائمة، ثم ابدأ جلسة جديدة أو شغّل ‎/reload mcp.',
        },
        {
          title: 'Hermes يعمل على خادم بلا متصفح. كيف أسجّل الدخول؟',
          content: 'افتح على جهاز آخر رابط التفويض الذي يطبعه Hermes والصق في الطرفية العنوان الذي ينتهي إليه المتصفح، أو شغّل hermes mcp login عبر تحويل المنافذ في SSH. ومع المفتاح البرمجي لا توجد خطوة متصفح أصلًا.',
        },
        {
          title: 'هل أستطيع كتابة الخادم في config.yaml يدويًا؟',
          content:
            'نعم. تحت mcp_servers في ‎~/.hermes/config.yaml أضف tadween بالعنوان ‎{api}/mcp مع ترويسة Authorization بقيمة "Bearer ${TADWEEN_API_KEY}"، ثم ضع TADWEEN_API_KEY=<your-api-key> في ‎~/.hermes/.env.',
        },
        {
          title: 'هل أستطيع تحديد أدوات tidlly التي يراها Hermes؟',
          content: 'نعم. عند إضافة الخادم يعرض Hermes قائمة بأدوات tidlly، فتختار منها ما يراه الوكيل.',
        },
      ],
    },
    paperclip: {
      title: 'Paperclip MCP: دع فريق وكلائك يجدول المنشورات | tidlly',
      description: 'أضف tidlly إلى Paperclip من صفحة Plugins كرابط خادم MCP، بتسجيل الدخول أو بمفتاح برمجي، وحدّد أي الوكلاء يجدول منشورات التواصل الاجتماعي.',
      h1: 'جدولة منشورات التواصل الاجتماعي مع Paperclip',
      bullets: ['أضف tidlly من Plugins كرابط خادم MCP', 'سجّل الدخول بحساب tidlly، أو أرسل مفتاحًا برمجيًا في ترويسة Authorization', 'اختر الوكلاء الذين يستخدمونه، واجعل كل إجراء Allowed أو Ask first أو Off'],
      blurb: 'رابط خادم MCP في صفحة Plugins',
      methods: {
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'موصِّل في صفحة Plugins',
          steps: [
            'في Paperclip افتح Plugins من الشريط الجانبي، ثم اختر Add > MCP server URL.',
            'الصق العنوان الظاهر أعلاه واختر Continue ثم Check link. واترك تسجيل الدخول على الخيار الافتراضي Let Paperclip check («Paperclip asks the server how to sign in»).',
            'يعلن tidlly أنه يدعم OAuth، فيسجّل Paperclip عميلًا ويأخذك إلى صفحة الدخول في tidlly. سجّل الدخول ووافق.',
            'في تبويب Permissions للاتصال، اختر الوكلاء الذين يستخدمونه واجعل كل إجراء Allowed أو Ask first أو Off.',
          ],
        },
        key: {
          label: 'مفتاح برمجي',
          how: 'الموصِّل نفسه، بمفتاحك',
          steps: [
            'انسخ مفتاحك من صفحة API وMCP في إعدادات tidlly. ثم في Paperclip افتح Plugins من الشريط الجانبي واختر Add > MCP server URL.',
            'الصق هذا العنوان واختر Continue:',
            'اختر Change بجانب سطر تسجيل الدخول، ثم Key or token («Paperclip sends your key as an Authorization header»)، وأدخل مفتاحك واختر Done:',
            'اختر Check link، ثم حدّد الوكلاء وصلاحيات الإجراءات في تبويب Permissions للاتصال.',
          ],
        },
      },
      connect: {
        title: 'أضف tidlly من Plugins',
        body: 'في Paperclip افتح Plugins واختر Add > MCP server URL والصق هذا العنوان. يسأل Paperclip tidlly عن طريقة الدخول، ثم يأخذك إلى tidlly لتوافق.',
      },
      demo: {
        lang: 'ar',
        prompt: 'اكتب بوست لينكدإن لصفحة Rakeeza عن المهام اللي قفلناها الأسبوع ده وجدوله يوم الاتنين الساعة 10.',
        tools: [
          { tool: 'integrationList', label: 'وجد Rakeeza على لينكدإن' },
          { tool: 'integrationSchedulePostTool', label: 'جدول منشورًا واحدًا' },
        ],
        reply: 'متجدول يوم الاتنين الساعة 10:00، وفيه الأربع مهام اللي اتقفلت الأسبوع ده.',
        posts: [{ net: 'linkedin-page', name: 'Rakeeza', text: 'ما أنجزه فريق Rakeeza هذا الأسبوع…', when: 'الاثنين 10:00' }],
      },
      ask: {
        prompt: 'جهّز 3 بوستات لصفحتنا على فيسبوك للأسبوع الجاي واحفظهم مسودات أوافق عليهم.',
        reply: 'اتحفظت 3 مسودات على صفحتكم في فيسبوك. هتلاقيهم في تقويم tidlly تراجعهم.',
        nets: ['facebook'],
      },
      alsoTry: ['اعرض قنواتنا في tidlly', 'إيه اللي متجدول الأسبوع ده؟', 'احفظه مسودة وما تنشروش'],
      compare: {
        title: 'تسجيل الدخول أم المفتاح البرمجي: أيهما أستخدم؟',
        sub: 'كلاهما يصل إلى أدوات tidlly نفسها، وكلاهما يُضاف من صفحة Plugins. تسجيل الدخول لا يترك مفتاحًا محفوظًا في Paperclip.',
        head: ['الطريقة', 'تسجيل الدخول (OAuth)', 'مفتاح برمجي'],
        rows: [
          ['العنوان', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['ما تختاره', 'Let Paperclip check، وهو الافتراضي', 'Change ثم Key or token'],
          ['أين يُحفظ السر', 'لا مفتاح: توافق على Paperclip في نافذة tidlly', 'في الاتصال، ويُرسَل في ترويسة Authorization'],
          ['كيف توقفه', 'ألغِ Paperclip من الإعدادات، التطبيقات المعتمدة', 'جدّد المفتاح من الإعدادات، API وMCP'],
        ],
        note: 'في الحالتين، تبويب Permissions هو ما يحدّد أي الوكلاء يستخدم tidlly وأي الإجراءات تُنفَّذ دون سؤال.',
      },
      prompts: [
        { tag: 'ملخص أسبوعي', nets: ['linkedin-page'], title: 'ما أنجزه الفريق', text: 'اكتب بوست لينكدإن لصفحتنا عن المهام اللي اتقفلت الأسبوع اللي فات وجدوله يوم الاتنين الساعة 10.', lang: 'ar' },
        { tag: 'إطلاق', nets: ['linkedin-page', 'threads'], title: 'أعلن عن مهمة منجزة', text: 'مهمة الإطلاق خلصت. اكتب إعلان لصفحتنا في لينكدإن ولثريدز واحفظ الاتنين مسودة.', lang: 'ar' },
        { tag: 'راجع الأسبوع', nets: ['facebook', 'instagram'], title: 'اعرف ما هو مجدول', text: 'إيه اللي متجدول على فيسبوك وإنستغرام الأسبوع ده؟ رتّبه باليوم.', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['facebook'], title: 'اكتب بالإنجليزية', text: 'Draft three posts for our Facebook page for next week and save them as drafts for me to approve.', lang: 'en' },
      ],
      versus: {
        title: 'Paperclip أم Claude Code أم Hermes Agent؟',
        sub: 'Paperclip يدير فريقًا من الوكلاء، وClaude Code وHermes Agent بيئتا تشغيل قد يعمل عليهما هؤلاء الوكلاء. هذه الصفحة عن Paperclip.',
        items: [
          { name: 'Paperclip', body: 'لوحة تحكم مفتوحة المصدر تستضيفها بنفسك لفريق من وكلاء الذكاء الاصطناعي، فيها هيكل تنظيمي ولوحة مهام وميزانيات. أضف tidlly من صفحة Plugins.', href: 'self' },
          { name: 'Claude Code', body: 'وكيل البرمجة من Anthropic في الطرفية. إن استخدمته وحده، فأمر claude mcp add واحد يضيف tidlly.', href: 'claude-code' },
          { name: 'Hermes Agent', body: 'وكيل من Nous Research تستضيفه بنفسك. إن استخدمته وحده، فأمر hermes mcp add واحد يضيف tidlly.', href: 'hermes-agent' },
        ],
      },
      notes: [
        'Paperclip تستضيفه بنفسك: يعمل على جهازك أو على خادم تتحكم فيه.',
        'أضف tidlly من صفحة Plugins. الخادم المضاف إلى إعدادات بيئة التشغيل نفسها (claude mcp add أو ‎~/.hermes/config.yaml) لا يصل إلى الوكلاء على Paperclip Runner.',
        'يضع Paperclip على tidlly وسم Unverified server لأنه ليس في كتالوجه المُراجَع. الوسم يخص المراجعة، ولا يعني أن الاتصال لا يعمل.',
        'تبدأ الإجراءات النشطة بوضع Allowed، ومنها إجراءات الكتابة. ويوصي Paperclip بجعل الكتابة Off ثم السماح بها عن قصد.',
      ],
      trouble: [
        'وكيل لا يستطيع استخدام tidlly: افتح تبويب Permissions للاتصال وتأكد أن الوكيل مسموح له وأن الإجراء ليس Off.',
        'أخطأ Paperclip في تحديد طريقة الدخول مع المفتاح: استخدم خيار Custom headers، بترويسة Authorization قيمتها Bearer ثم مفتاحك.',
        'أضفت tidlly بالأمر claude mcp add أو في ‎~/.hermes/config.yaml: الوكلاء على Paperclip Runner لا يرونه. أضفه من صفحة Plugins.',
        'لا يرى Paperclip أي قنوات: اربط حساباتك الاجتماعية في tidlly أولًا، ثم اطلب من أحد الوكلاء عرض قنواتك.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـPaperclip؟',
          content: 'افتح Plugins من الشريط الجانبي واختر Add > MCP server URL والصق ‎{api}/mcp-oauth-dynamic، ثم اختر Continue ثم Check link. يأخذك Paperclip إلى tidlly لتسجّل الدخول، ثم حدّد من يستخدمه في تبويب Permissions.',
        },
        {
          title: 'لماذا يكتب Paperclip عبارة Unverified server؟',
          content: 'tidlly ليس في كتالوج Paperclip المُراجَع، فيضع عليه وسم Unverified server. الوسم يخص المراجعة، ولا يعني أن الاتصال لا يعمل.',
        },
        {
          title: 'هل أستطيع منع وكيل من النشر وحده؟',
          content: 'نعم. في تبويب Permissions للاتصال اجعل كل إجراء Allowed أو Ask first أو Off. تبدأ الإجراءات النشطة بوضع Allowed، ومنها الكتابة، ويوصي Paperclip بجعل الكتابة Off ثم السماح بها عن قصد.',
        },
        {
          title: 'هل أكتب كلمة Bearer قبل المفتاح؟',
          content: 'لا يذكر توثيق Paperclip هل يضيفها خيار Key or token. و tidlly يقبل المفتاح بكلمة Bearer أو دونها، فأدخل المفتاح وحده.',
        },
      ],
    },
    rakazo: {
      title: 'Rakazo MCP: جدولة منشورات التواصل من بوتك | tidlly',
      description: 'أضف tidlly إلى Rakazo من Connect apps كخادم MCP بعيد، عبر OAuth أو برمز Bearer، ثم اختر Use in this bot واطلب من بوتك جدولة منشوراتك.',
      h1: 'جدولة منشورات التواصل الاجتماعي مع Rakazo',
      bullets: ['أضف tidlly من Connect apps كخادم MCP بعيد', 'اتصل عبر OAuth، أو الصق مفتاحًا برمجيًا كرمز Bearer', 'اختر Use in this bot ثم اطلب في المحادثة'],
      blurb: 'خادم MCP بعيد من Connect apps',
      methods: {
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'خادم MCP بعيد في Integrations',
          steps: [
            'على الويب أو تطبيق سطح المكتب، اختر Connect apps أسفل الشريط الجانبي لتفتح Integrations.',
            'اختر + ثم MCP server، وأضف خادم MCP البعيد لـ tidlly بعنوان HTTPS الظاهر أعلاه.',
            'اختر Connect OAuth عند الخادم (تجده تحت Manage MCP servers)، ثم سجّل الدخول إلى tidlly ووافق. يسجّل Rakazo نفسه لدى tidlly عند أول Connect OAuth، فلا حاجة إلى معرّف عميل.',
            'لتمنحه للبوت الذي تحادثه، افتح الخادم في Integrations واختر Use in this bot. وإذا طلب البوت الإذن أولًا فاختر Approve.',
          ],
        },
        key: {
          label: 'مفتاح برمجي (Bearer token)',
          how: 'الخادم نفسه، برمز Bearer',
          steps: [
            'انسخ مفتاحك من صفحة API وMCP في إعدادات tidlly.',
            'في Rakazo اختر Connect apps أسفل الشريط الجانبي لتفتح Integrations.',
            'اختر + ثم MCP server، وأدخل عنوان HTTPS هذا:',
            'اختر Bearer token طريقةً للمصادقة والصق مفتاحك، ثم اختر Verify and add:',
            'افتح الخادم في Integrations واختر Use in this bot.',
          ],
        },
      },
      connect: {
        title: 'أضف tidlly من Connect apps',
        body: 'في Rakazo اختر Connect apps ثم + ثم MCP server وأضف هذا العنوان. ثم اختر Connect OAuth وسجّل الدخول إلى tidlly.',
      },
      demo: {
        lang: 'ar',
        prompt: 'اكتب ملخص الأسبوع لـNile Studio على فيسبوك وإنستغرام وجدول الاتنين يوم الجمعة الساعة 6 المغرب.',
        tools: [
          { tool: 'integrationList', label: 'وجد Nile Studio على فيسبوك وإنستغرام' },
          { tool: 'integrationSchedulePostTool', label: 'جدول منشورين' },
        ],
        reply: 'الاتنين متجدولين يوم الجمعة الساعة 18:00، واحد لفيسبوك وواحد أقصر لإنستغرام.',
        posts: [
          { net: 'facebook', name: 'Nile Studio', text: 'هذا الأسبوع في Nile Studio: الجديد…', when: 'الجمعة 18:00' },
          { net: 'instagram', name: 'Nile Studio', text: 'أسبوع في الاستوديو، في أربع صور…', when: 'الجمعة 18:00' },
        ],
      },
      ask: {
        prompt: 'إيه اللي هينزل على قنواتنا بكرة؟',
        reply: 'بوستين بكرة: فيسبوك الساعة 10:00 وإنستغرام الساعة 18:00. الاتنين في تقويم tidlly.',
        nets: ['facebook', 'instagram'],
      },
      alsoTry: ['اعرض قنواتي في tidlly', 'إيه اللي متجدول الأسبوع ده؟', 'اكتب بوست الأحد واحفظه مسودة'],
      compare: {
        title: 'OAuth أم رمز Bearer: أيهما أستخدم؟',
        sub: 'كلاهما يصل إلى أدوات tidlly نفسها. توثيق Rakazo يذكر خطوات رمز Bearer كاملة، أما خطوات OAuth ففيها اختيار واحد لا يسمّيه التوثيق.',
        head: ['الطريقة', 'تسجيل الدخول (OAuth)', 'مفتاح برمجي (Bearer token)'],
        rows: [
          ['العنوان', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['ما تختاره', 'أضف الخادم ثم Connect OAuth', 'Bearer token ثم Verify and add'],
          ['أين يُحفظ السر', 'لا مفتاح: توافق على Rakazo في نافذة tidlly', 'في الخادم الذي حفظته في Rakazo'],
          ['كيف توقفه', 'ألغِ Rakazo من الإعدادات، التطبيقات المعتمدة', 'جدّد المفتاح من الإعدادات، API وMCP'],
        ],
        note: 'صفحة Connect apps في توثيق Rakazo تذكر للخادم الجديد الخيارات No auth وBearer token وAPI key header، ولا تحدّد أيها تختار قبل Connect OAuth. إن لم تتضح الخطوة في نسختك، فاستخدم طريقة رمز Bearer.',
      },
      prompts: [
        { tag: 'ملخص أسبوعي', nets: ['facebook', 'instagram'], title: 'ملخص كل جمعة', text: 'كل يوم جمعة الساعة 4 اكتب ملخص أسبوعنا لفيسبوك وإنستغرام وجدول الاتنين الساعة 6.', lang: 'ar' },
        { tag: 'مراجعة الصباح', nets: ['linkedin-page', 'threads'], title: 'أخبرني بما ينزل اليوم', text: 'كل يوم الصبح قول لي إيه اللي متجدول على قنواتنا النهارده وأنهي قنوات فاضية.', lang: 'ar' },
        { tag: 'عند الحدث', nets: ['linkedin'], title: 'انشر عندما يحدث شيء', text: 'لما أبعت لك تقييم من عميل، حوّله لبوست لينكدإن واحفظه مسودة.', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['instagram'], title: 'اكتب بالإنجليزية', text: 'Every Thursday, write an Instagram post about our weekend offers and schedule it for 8 pm.', lang: 'en' },
      ],
      versus: {
        title: 'Rakazo أم OpenClaw أم Hermes Agent؟',
        sub: 'الثلاثة وكلاء مفتوحو المصدر تستطيع تشغيلهم بنفسك، وRakazo متاح مستضافًا أيضًا. هذه الصفحة عن Rakazo.',
        items: [
          { name: 'Rakazo', body: 'منصة بوتات تعمل طوال الوقت من Inbox Zero Inc.، مستضافة على app.rakazo.com أو على خادمك. لكل بوت ذاكرته ومهامه الدورية (routines) وحاسوبه. أضف tidlly من Connect apps.', href: 'self' },
          { name: 'OpenClaw', body: 'مساعد تستضيفه بنفسك، يعمل كـGateway ويحادثك عبر تطبيقات المحادثة. أمر واحد في الطرفية يحفظ tidlly.', href: 'openclaw' },
          { name: 'Hermes Agent', body: 'وكيل من Nous Research تستضيفه بنفسك، وتشغّله من الطرفية أو من تطبيق سطح المكتب أو من بوابة مراسلة. أمر واحد يضيف tidlly.', href: 'hermes-agent' },
        ],
      },
      notes: [
        'في خطوات OAuth فجوة في توثيق Rakazo: لا يذكر أي طريقة مصادقة تختارها قبل Connect OAuth. أما طريقة رمز Bearer فموثّقة من أولها إلى آخرها.',
        'Rakazo المستضاف خطة مدفوعة مع تجربة مجانية 7 أيام، والاستضافة الذاتية مجانية.',
        'يجب أن يكون خادم MCP المخصّص على عنوان HTTPS عام، وعنوان tidlly كذلك. والخوادم المخصّصة تعمل على أي خادم Rakazo، ومنها المستضاف ذاتيًا بلا كتالوج تطبيقات.',
        'يتوقف استدعاء الأداة بعد ست دقائق إذا لم يصل من الخادم رد أو تقدّم.',
      ],
      trouble: [
        'لا تجد Connect OAuth: الخادم مدرج تحت Manage MCP servers. وإن لم يتضح مسار OAuth في نسختك، فاستخدم طريقة رمز Bearer.',
        'البوت لا يستخدم tidlly: افتح الخادم في Integrations واختر Use in this bot. وإذا طلب البوت الإذن أولًا فاختر Approve.',
        'مع رمز Bearer: تأكد أن المفتاح بلا مسافات زائدة ولم يُجدَّد.',
        'لا يرى Rakazo أي قنوات: اربط حساباتك الاجتماعية في tidlly أولًا، ثم اطلب من البوت عرض قنواتك.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـRakazo؟',
          content:
            'على الويب أو تطبيق سطح المكتب، اختر Connect apps ثم + ثم MCP server وأضف ‎{api}/mcp-oauth-dynamic. اختر Connect OAuth وسجّل الدخول إلى tidlly، ثم اختر Use in this bot. ومع المفتاح البرمجي استخدم ‎{api}/mcp واختر Bearer token.',
        },
        {
          title: 'OAuth أم رمز Bearer: أيهما أستخدم؟',
          content: 'مع OAuth لا مفتاح تحفظه، ويسجّل Rakazo نفسه لدى tidlly عند أول Connect OAuth. وخطوات رمز Bearer هي التي يذكرها توثيق Rakazo كاملة، فاستخدمها إن لم يتضح مسار OAuth في نسختك.',
        },
        {
          title: 'هل يعمل مع Rakazo المستضاف ذاتيًا؟',
          content: 'نعم. الخوادم المخصّصة تعمل على أي خادم Rakazo، ومنها المستضاف ذاتيًا بلا كتالوج تطبيقات. وعنوان tidlly HTTPS عام، فلا حاجة إلى الإعداد MCP_ALLOW_PRIVATE_ENDPOINT الذي يسمح بالعناوين الخاصة.',
        },
        {
          title: 'هل أحتاج إلى خطة Rakazo مدفوعة؟',
          content: 'Rakazo المستضاف خطة مدفوعة مع تجربة مجانية 7 أيام، والاستضافة الذاتية مجانية. ومن جهة tidlly، اتصال MCP متاح في كل الخطط.',
        },
      ],
    },
    cursor: {
      title: 'Cursor MCP: جدولة منشوراتك على مواقع التواصل | tidlly',
      description: 'أضف tidlly إلى ملف mcp.json في Cursor، بتسجيل الدخول أو بمفتاح برمجي يُقرأ من بيئتك، واطلب من وكيل Cursor جدولة منشورات عمّا تبنيه.',
      h1: 'جدولة منشورات التواصل الاجتماعي من Cursor',
      bullets: ['كتلة واحدة في ملف mcp.json في Cursor', 'تسجيل دخول بـ tidlly، أو مفتاح برمجي يُقرأ من بيئتك', 'انشر عمّا بنيته دون أن تغادر المحرر'],
      blurb: 'بضعة أسطر في mcp.json',
      methods: {
        oauth: {
          label: 'تسجيل الدخول (OAuth)',
          how: 'أضف الخادم ثم سجّل الدخول',
          steps: [
            'افتح الملف ‎~/.cursor/mcp.json في مجلدك الرئيسي (أنشئه إن لم يكن موجودًا) وأضف الكتلة الظاهرة أعلاه. ولمشروع واحد فقط استخدم ‎.cursor/mcp.json داخل ذلك المشروع.',
            'احفظ الملف وأعد تشغيل التطبيق.',
            'يسجّل التطبيق الدخول عبر OAuth. أكمل تسجيل الدخول إلى tidlly في المتصفح حين يطلب.',
            'راجع الخادم من Customize → MCPs في الشريط الجانبي، ومن هناك تستطيع تفعيله أو إيقافه.',
          ],
        },
        key: {
          label: 'مفتاح برمجي',
          how: 'مفتاح يُقرأ من بيئتك',
          steps: [
            'انسخ مفتاحك من صفحة API وMCP في إعدادات tidlly واضبط TADWEEN_API_KEY في ملف إعدادات الطرفية، ليقرأه التطبيق:',
            'أضف هذا إلى ‎~/.cursor/mcp.json. يقرأ Cursor المفتاح من المتغيّر، فلا يُكتب في الملف أبدًا:',
            'احفظ الملف وأعد تشغيل التطبيق، ثم راجع الخادم من Customize → MCPs.',
          ],
        },
      },
      connect: {
        title: 'أضف tidlly إلى mcp.json',
        body: 'الصق هذا في ‎~/.cursor/mcp.json واحفظ وأعد تشغيل التطبيق. يطلب منك تسجيل الدخول إلى tidlly في المتصفح.',
      },
      demo: {
        lang: 'ar',
        prompt: 'اكتب بوست لينكدإن عن الوضع الداكن اللي لسه خلصناه وجدوله على البروفايل بتاعي الأربع الساعة 11.',
        tools: [
          { tool: 'integrationList', label: 'وجد حسابك على لينكدإن' },
          { tool: 'integrationSchedulePostTool', label: 'جدول منشورًا واحدًا' },
        ],
        reply: 'متجدول الأربع الساعة 11:00 على البروفايل بتاعك.',
        posts: [{ net: 'linkedin', name: 'Omar Hassan', text: 'الوضع الداكن نزل، وبيمشي مع إعدادات جهازك…', when: 'الأربعاء 11:00' }],
      },
      ask: {
        prompt: 'اكتب بوست لينكدإن عن الميزة اللي في البرانش ده واحفظه مسودة ليوم الأربع.',
        reply: 'اتحفظ مسودة ليوم الأربع على البروفايل بتاعك في لينكدإن. هتلاقيه في تقويم tidlly تراجعه.',
        nets: ['linkedin'],
      },
      alsoTry: ['اعرض قنواتي في tidlly', 'إيه اللي هيتنشر بكرة؟', 'انشر الإصدار ده على ثريدز كمان'],
      compare: {
        title: 'تسجيل الدخول أم المفتاح البرمجي: أيهما أختار؟',
        sub: 'كلاهما يصل إلى أدوات tidlly نفسها. تسجيل الدخول يُبقي كل الأسرار خارج ملفاتك، والمفتاح يُقرأ من بيئتك.',
        head: ['الطريقة', 'تسجيل الدخول (OAuth)', 'مفتاح برمجي'],
        rows: [
          ['العنوان', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['ما يُكتب في mcp.json', 'العنوان فقط', 'العنوان وترويسة Authorization تقرأ ‎${env:TADWEEN_API_KEY}'],
          ['أين يُحفظ السر', 'لا مكان في ملفاتك: توافق على Cursor في نافذة tidlly', 'في متغيّر بيئة في ملف إعدادات الطرفية'],
          ['كيف توقفه', 'ألغِ Cursor من الإعدادات، التطبيقات المعتمدة', 'جدّد المفتاح من الإعدادات، API وMCP'],
        ],
        note: 'تسجيل الدخول هو الخيار الأبسط. وكلاهما يعمل في كل مشروع من ‎~/.cursor/mcp.json، أو في مشروع واحد من ‎.cursor/mcp.json.',
      },
      prompts: [
        { tag: 'أطلقها', nets: ['linkedin'], title: 'أعلن عمّا بنيته', text: 'اكتب بوست لينكدإن عن الميزة اللي في البرانش ده بالعربي واحفظه مسودة.', lang: 'ar' },
        { tag: 'ملاحظات الإصدار', nets: ['linkedin', 'threads'], title: 'إصدار واحد وقناتان', text: 'جدول بوست لينكدإن وثريد على ثريدز عن الإصدار ده يوم الاتنين الساعة 9.', lang: 'ar' },
        { tag: 'راجع الغد', nets: ['facebook', 'instagram'], title: 'اعرف ما سيُنشر', text: 'إيه اللي هيتنشر بكرة؟', lang: 'ar' },
        { tag: 'بالإنجليزية', nets: ['facebook'], title: 'اكتب بالإنجليزية', text: 'Write a Facebook post about the feature in this branch and save it as a draft.', lang: 'en' },
      ],
      versus: {
        title: 'Cursor أم Claude Code أم Codex؟',
        sub: 'الثلاثة وكلاء برمجة يستطيعون النشر على tidlly وأنت تعمل. هذه الصفحة عن Cursor، المحرر.',
        items: [
          { name: 'Cursor', body: 'محرر كود بالذكاء الاصطناعي. أضف tidlly إلى mcp.json واطلب من وكيله داخل المحرر، بتسجيل الدخول أو بمفتاح برمجي.', href: 'self' },
          { name: 'Claude Code', body: 'وكيل Anthropic في الطرفية. أمر claude mcp add واحد يضيف tidlly، ثم تسجّل الدخول من ‎/mcp.', href: 'claude-code' },
          { name: 'Codex', body: 'وكيل البرمجة من OpenAI في الطرفية والمحرر. يتصل كخادم MCP بعيد، بتسجيل الدخول أو بمفتاح.', href: 'codex' },
        ],
      },
      notes: [
        'موقع Cursor نفسه يسمّي التطبيق الآن Grok Build. الخطوات هنا لم تتغير، والملف ما زال ‎~/.cursor/mcp.json.',
        'في Enterprise يستطيع المسؤول حصر خوادم MCP المسموح بتشغيلها في قائمة.',
        'الوكلاء السحابيون لا يقرؤون ‎~/.cursor/mcp.json، بل يستخدمون الخوادم المضبوطة في تطبيق الويب ولفريقك.',
      ],
      trouble: [
        'الخادم لا يظهر: احفظ الملف وأعد تشغيل التطبيق وانظر في Customize → MCPs.',
        'مع المفتاح: يجب أن يكون TADWEEN_API_KEY مضبوطًا حيث يبدأ التطبيق. أعد تشغيل التطبيق بعد تعديل ملف إعدادات الطرفية، وتأكد أن المفتاح لم يُجدَّد.',
        'tidlly غير مفعّل: افتح Customize → MCPs في الشريط الجانبي وفعّل tadween.',
      ],
      faq: [
        {
          title: 'كيف أربط tidlly بـCursor؟',
          content: 'أضف خادمًا باسم tadween وعنوانه ‎{api}/mcp-oauth-dynamic إلى ‎~/.cursor/mcp.json واحفظ وأعد تشغيل التطبيق. أكمل تسجيل الدخول إلى tidlly في المتصفح حين يطلب، ثم راجع الخادم من Customize → MCPs.',
        },
        {
          title: 'إعداد عام أم لكل مشروع؟',
          content: 'يجعل ‎~/.cursor/mcp.json tidlly متاحًا في كل مشروع. أما ‎.cursor/mcp.json داخل مشروع فيحصره فيه.',
        },
        {
          title: 'هل أستطيع إبقاء المفتاح خارج mcp.json؟',
          content: 'نعم. طريقة المفتاح أعلاه تستخدم ‎${env:TADWEEN_API_KEY}، فلا يوجد في الملف سوى اسم المتغيّر. ومع تسجيل الدخول لا مفتاح إطلاقًا.',
        },
        {
          title: 'الأدوات لا تظهر. ماذا أراجع؟',
          content: 'تأكد أن العنوان مكتوب بدقة، واحفظ الملف وأعد تشغيل التطبيق، ثم انظر في Customize → MCPs. ومع المفتاح يجب أن يكون TADWEEN_API_KEY مضبوطًا حيث يبدأ التطبيق، وألا يكون المفتاح قد جُدِّد.',
        },
      ],
    },
  },
  status: {
    'openai-dots': {
      title: 'OpenAI dots و tidlly: ما توثّقه OpenAI اليوم | tidlly',
      description: 'هل يستطيع dot من OpenAI جدولة منشوراتك عبر tidlly؟ توثّق OpenAI خوادم MCP المخصّصة في ChatGPT لا في dots. ما يقوله توثيقها، وما يعمل اليوم.',
      h1: 'OpenAI dots و tidlly',
      bullets: ['يستخدم الـdot الإضافات المثبّتة في حسابك على ChatGPT', 'لا تذكر OpenAI هل تشمل إضافات MCP المخصّصة', 'ولـChatGPT نفسه خطوات موثّقة لربط tidlly'],
      blurb: 'ما توثّقه OpenAI وما لا توثّقه',
      stand: {
        summary: 'توثّق OpenAI إضافة خادم MCP خاص بك إلى ChatGPT، فيصبح إضافة (plugin). لكنها لا تذكر هل يستطيع الـdot استخدام إضافة أُنشئت بهذه الطريقة، ولذلك لا تستطيع هذه الصفحة أن تقول إن tidlly يعمل داخل dot.',
        documented: [
          'تستطيع إضافة خادم MCP مخصّص في ChatGPT، فيصبح إضافة ضمن إضافاتك الشخصية أو في مساحة عملك.',
          'يستطيع الـdot استخدام الإضافات المدعومة المثبّتة والمفعّلة في حسابك.',
          'شاشة Plugins في الـdot تستخدم إعدادات ChatGPT المشتركة.',
        ],
        missing: [
          'هل تُعدّ إضافة MCP المخصّصة، غير المدرجة في دليل OpenAI، إضافة مدعومة للـdot.',
          'أي التطبيقات يستطيع الـdot استخدامها: تقول OpenAI إن التطبيقات المتاحة قد تختلف.',
          'أي خطوات لإضافة خادم MCP إلى الـdot نفسه.',
        ],
      },
      today: {
        body: 'لا شيء هنا ادعاء عن dots. هذه هي الطرق الموثّقة اليوم.',
        points: [
          'استخدم ChatGPT. إضافة tidlly إليه كخادم MCP مخصّص موثّقة، وخطواتها في صفحة ChatGPT. وتوثّقها OpenAI لخطط Business وEnterprise وEdu، على الويب.',
          'استخدم الوكيل داخل tidlly. يكتب منشوراتك ويجدولها ويعرضها، دون أي ربط.',
          'استخدم أداة ذكاء اصطناعي أخرى توثّق شركتها إضافة خادم MCP بعيد، بالعنوان أدناه.',
        ],
      },
      methods: {},
      faq: [
        {
          title: 'هل يستطيع dot من OpenAI جدولة منشورات في tidlly؟',
          content: 'لا يذكر توثيق OpenAI ذلك. يستطيع الـdot استخدام الإضافات المدعومة المثبّتة في حسابك على ChatGPT، لكن لا توجد صفحة لدى OpenAI تقول هل تشمل إضافات MCP المخصّصة، وهي الطريقة التي يُضاف بها tidlly إلى ChatGPT. لذلك لا يذكر tidlly dots ضمن طرق الربط.',
        },
        {
          title: 'ما الذي يعمل اليوم؟',
          content: 'ChatGPT. توثّق OpenAI إضافة خادم MCP مخصّص من Plugins في ChatGPT على الويب، لخطط Business وEnterprise وEdu، وخطواتها في صفحة ChatGPT. أما الوكيل داخل tidlly فلا يحتاج أي إعداد.',
        },
        {
          title: 'هل لـ tidlly إضافة في دليل OpenAI؟',
          content: 'لا. tidlly غير مُدرج في أي متجر لتطبيقات الذكاء الاصطناعي. وحيث توثّق الأداة إضافة خادم MCP بعيد خاص بك، تضيف tidlly بنفسك.',
        },
        {
          title: 'هل تؤثر خطتي في ChatGPT؟',
          content: 'تقول OpenAI إن الوصول إلى dots يعتمد على خطتك ومنطقتك وإعدادات مساحة عملك. وتوثّق، في صفحة أخرى، إضافة خادم MCP مخصّص في ChatGPT لخطط Business وEnterprise وEdu فقط. ولا تذكر أيٌّ من الصفحتين أن الـdot يستطيع استخدام ذلك الخادم.',
        },
      ],
    },
    'claude-duet': {
      title: 'Claude Duet و tidlly: ما توثّقه Anthropic اليوم | tidlly',
      description: 'هل يستطيع Claude Duet جدولة منشوراتك عبر tidlly؟ تقول Anthropic إن موصِّلات حسابك في Claude تنتقل إلى Duet، لكنها لا تذكر هل تشمل الموصِّلات المخصّصة.',
      h1: 'Claude Duet و tidlly',
      bullets: ['يعمل Claude Duet على حسابك في Claude، بالموصِّلات التي أعددتها فيه', 'لا تذكر Anthropic هل تشمل الموصِّلات المخصّصة', 'ولـClaude نفسه خطوات موثّقة لربط tidlly'],
      blurb: 'ما توثّقه Anthropic وما لا توثّقه',
      stand: {
        summary:
          'تقول Anthropic إن Claude Duet يعمل على حسابك في Claude، فتجد فيه الموصِّلات التي أعددتها في Claude من أول رسالة. وتقول أيضًا إن بعض الموصِّلات يعمل في Duet بقيود أو ليس متاحًا بعد، ومقالها عن الموصِّلات المخصّصة يذكر Claude وCowork وClaude Desktop ولا يذكر Duet. لذلك لا تستطيع هذه الصفحة أن تقول إن tidlly يعمل داخل Claude Duet.',
        documented: [
          'يعمل Claude Duet على حسابك في Claude، فتنتقل إليه الذاكرة والمهارات والموصِّلات التي أعددتها هناك.',
          'تستطيع إضافة tidlly إلى Claude كموصِّل مخصّص. وتوثّق Anthropic ذلك في Claude وCowork وClaude Desktop.',
          'Claude Duet متاح في خطط Pro وMax وUltra وTeam في الدول المدعومة. وليس متاحًا في خطة Free، ولا حيث تُدفع الخطة المدفوعة في المملكة المتحدة أو سويسرا أو المنطقة الاقتصادية الأوروبية.',
          'في خطة Team يفعّل أحد المالكين Claude Duet من Organization settings ثم Products ثم Claude Duet.',
        ],
        missing: [
          'هل الموصِّل المخصّص، غير المدرج في دليل Anthropic، متاح في Claude Duet.',
          'أي الموصِّلات مقيّد أو غير متاح في Duet. تقول Anthropic إن بعضها كذلك، وتذكر Slack مثالًا على موصِّل بميزات محدودة.',
          'أي خطوات لإضافة خادم MCP إلى Claude Duet نفسه.',
        ],
      },
      today: {
        body: 'لا شيء هنا ادعاء عن Claude Duet. هذه هي الطرق الموثّقة اليوم.',
        points: [
          'استخدم Claude. إضافة tidlly إليه كموصِّل مخصّص موثّقة، وخطواتها في صفحة Claude. ولا تذكر Anthropic هل يستطيع Claude Duet استخدامه بعد ذلك.',
          'استخدم الوكيل داخل tidlly. يكتب منشوراتك ويجدولها ويعرضها، دون أي ربط.',
          'استخدم أداة ذكاء اصطناعي أخرى توثّق شركتها إضافة خادم MCP بعيد، بالعنوان أدناه.',
        ],
      },
      methods: {},
      faq: [
        {
          title: 'هل يستطيع Claude Duet جدولة منشورات في tidlly؟',
          content: 'لا يذكر توثيق Anthropic ذلك. تنتقل إلى Claude Duet موصِّلات حسابك في Claude، لكن لا توجد صفحة عن Duet تذكر الموصِّلات المخصّصة، وهي الطريقة التي يُضاف بها tidlly إلى Claude. لذلك لا يذكر tidlly Claude Duet ضمن طرق الربط.',
        },
        {
          title: 'إذا أضفت tidlly إلى Claude، فهل يراه Claude Duet؟',
          content: 'هذا غير مذكور. تقول Anthropic إن الموصِّلات التي أعددتها في Claude موجودة في Duet، وتقول أيضًا إن بعض الموصِّلات يعمل فيه بقيود أو ليس متاحًا بعد. ومقالها عن الموصِّلات المخصّصة يذكر Claude وCowork وClaude Desktop، لا Duet.',
        },
        {
          title: 'في أي خطط Claude يتوفر Claude Duet؟',
          content:
            'تذكر Anthropic خطط Pro وMax وUltra وTeam، في الدول المدعومة. وهو غير متاح في Free، ولا حيث تُدفع الخطة المدفوعة في المملكة المتحدة أو سويسرا أو المنطقة الاقتصادية الأوروبية، ويمكن لعملاء Enterprise طلب نسخة تجريبية خاصة. وفي خطط Team يجب أن يفعّله أحد المالكين، وتقول Anthropic إنه يُفعَّل تلقائيًا في 17 ديسمبر 2026 ما لم يُبقِه المالك معطّلًا. ويستخدم Duet حدود الاستخدام نفسها في خطتك مع بقية Claude، ومنها ما تستهلكه مراجعاته في الخلفية.',
        },
        {
          title: 'ما الذي يعمل اليوم؟',
          content: 'Claude. توثّق Anthropic إضافة tidlly كموصِّل مخصّص، وخطواتها في صفحة Claude. أما الوكيل داخل tidlly فلا يحتاج أي إعداد.',
        },
      ],
    },
    nanoclaw: {
      title: 'NanoClaw و tidlly: ما يوثّقه NanoClaw اليوم | tidlly',
      description: 'يوثّق NanoClaw إضافة خادم MCP بعيد بعنوانه، لكنه لا يوثّق تسجيل الدخول ولا الترويسة التي يُرسل فيها المفتاح. ما يقوله توثيقه، وما يعمل مع tidlly اليوم.',
      h1: 'NanoClaw و tidlly',
      bullets: ['يوثّق NanoClaw إضافة خادم MCP بعيد إلى مجموعة وكلاء بعنوانه', 'لا يوثّق تسجيل دخول لهذا الخادم، ولا طريقة دقيقة لإرسال المفتاح', 'لذلك لا توجد بعد خطوات كاملة لربط tidlly'],
      blurb: 'العنوان موثّق، وبيانات الاعتماد لا',
      stand: {
        summary:
          'يشرح توثيق NanoClaw إضافة خادم MCP بعيد من نوع Streamable HTTP إلى مجموعة وكلاء بعنوانه. لكنه لا يوثّق تسجيل دخول عبر OAuth لخادم تضيفه بنفسك، ويقول إن مكان بيانات الاعتماد هو خزنة بوابة الاعتماد دون أن يذكر الترويسة التي تُرسل فيها. وخادم MCP في tidlly يحتاج تسجيل دخول أو مفتاحًا، فلا يمكن كتابة الخطوات دون تخمين.',
        documented: [
          'تضيف خادم MCP بعيدًا من نوع Streamable HTTP إلى مجموعة وكلاء بالأمر ncl groups config add-mcp-server مع ‎--url، ثم تعيد تشغيل المجموعة.',
          'يقبل الخادم البعيد ‎--headers، وهو كائن JSON، للترويسات غير السرّية. ويقول NanoClaw إن بيانات الاعتماد الحقيقية تبقى في الخزنة.',
          'بوابة الاعتماد (OneCLI Agent Vault افتراضيًا، أو Iron Proxy) تحفظ السرّ باسم ونمط للمضيف، وتضيفه إلى الطلبات المتجهة إلى ذلك المضيف.',
          'يجب أن يكون عنوان خادم MCP البعيد بصيغة HTTPS. وتُرفض العناوين التي تتضمن بيانات اعتماد أو معاملات استعلام تشبه الأسرار.',
        ],
        missing: [
          'تسجيل دخول عبر OAuth لخادم MCP تضيفه بنفسك.',
          'الترويسة التي يُرسل فيها السرّ المحفوظ في الخزنة إلى مضيف خاص بك، مثل مضيف tidlly.',
          'مثال كامل، من أوله إلى آخره، لخادم MCP بعيد يُضاف إليه المفتاح من الخزنة.',
        ],
      },
      today: {
        body: 'لا توجد خطوات كاملة لـNanoClaw نقدّمها. هذه هي الطرق الموثّقة اليوم.',
        points: [
          'استخدم الوكيل داخل tidlly. يكتب منشوراتك ويجدولها ويعرضها، دون أي ربط.',
          'استخدم أداة توثّق شركتها إضافة خادم MCP بعيد، مثل Claude Code أو ChatGPT أو Claude. لكل منها صفحة بالخطوات الدقيقة.',
          'وإن جرّبت NanoClaw مع ذلك، فأبقِ مفتاح tidlly في خزنة البوابة. يقول NanoClaw إن القيم التي تُمرَّر عبر ‎--env تُكتب في ملف container.json الخاص بالوكيل، ويستطيع الوكيل قراءته.',
        ],
      },
      methods: {},
      faq: [
        {
          title: 'هل يستطيع NanoClaw جدولة منشورات في tidlly؟',
          content: 'ليس بخطوات موثّقة. يوثّق NanoClaw إضافة خادم MCP بعيد بعنوانه، لكنه لا يوثّق تسجيل دخول له ولا الترويسة التي ترسل فيها خزنته المفتاح، وخادم tidlly يحتاج أحد الأمرين. لذلك لا يذكر tidlly NanoClaw ضمن طرق الربط.',
        },
        {
          title: 'ما الذي يوثّقه NanoClaw لخادم MCP بعيد؟',
          content:
            'أمرًا: ncl groups config add-mcp-server --id <group-id> --name tadween --url ‎{api}/mcp ثم ncl groups restart --id <group-id>‎. هذا يضيف الخادم بعنوانه، لكنه لا يرسل مفتاحك في tidlly، ولا يشرح توثيق NanoClaw كيف ترسله الخزنة.',
        },
        {
          title: 'هل أضع مفتاح tidlly في ‎--headers؟',
          content: 'يقول NanoClaw إن ‎--headers للترويسات غير السرّية، وإن بيانات الاعتماد الحقيقية مكانها الخزنة. ويحذّر أيضًا من أن القيم التي تُمرَّر عبر ‎--env تنتهي في ملف container.json الخاص بالوكيل، ويستطيع الوكيل قراءته. لذلك لا تقدّم هذه الصفحة خطوات للمفتاح.',
        },
        {
          title: 'هل NanoClaw خدمة مستضافة؟',
          content: 'لا. NanoClaw مفتوح المصدر وتستضيفه بنفسك: تشغّله أنت وتشغّل بوابة الاعتماد الخاصة به، ويعمل كل وكيل في حاوية خاصة به.',
        },
        {
          title: 'كيف أجدول بالذكاء الاصطناعي في tidlly اليوم؟',
          content: 'استخدم الوكيل داخل tidlly، أو اربط أداة توثّق شركتها إضافة خادم MCP بعيد. لكل من Claude Code وChatGPT وClaude صفحة بالخطوات.',
        },
      ],
    },
    muse: {
      title: 'Muse و tidlly: ما توثّقه Meta اليوم | tidlly',
      description: 'توثّق Meta موصِّلات مخصّصة ينشئها Muse في المحادثة، لكنها لا تذكر MCP ولا عنوان خادم ولا تسجيل دخول. ما تقوله صفحات مساعدتها، وما يعمل اليوم.',
      h1: 'Muse و tidlly',
      bullets: ['يستطيع Muse إنشاء موصِّل مخصّص حين تطلب منه ذلك في المحادثة', 'صفحة مساعدة Meta لا تذكر MCP ولا عنوان خادم', 'tidlly غير مُدرج في Connectors داخل Muse'],
      blurb: 'موصِّلات مخصّصة في المحادثة، بلا خطوات MCP',
      stand: {
        summary:
          'توثّق Meta طريقة واحدة للوصول إلى خدمة غير موجودة في قائمة Connectors في Muse: أن تطلب من Muse في المحادثة إنشاء موصِّل مخصّص. ولا تذكر صفحة مساعدتها MCP ولا عنوان خادم ولا تسجيل دخول عبر OAuth ولا صيغة ترويسة، فلا توجد خطوات دقيقة لإضافة tidlly.',
        documented: [
          'إذا لم تكن الخدمة في قائمة Connectors، تستطيع أن تطلب من Muse إنشاء موصِّل مخصّص.',
          'يستطيع Muse كتابة موصِّلاته المخصّصة للخدمات التي لها واجهات برمجية (API) أو أدوات سطر أوامر (CLI).',
          'قد يتضمن إنشاء الموصِّل جلب معلومات الواجهة البرمجية من الخدمة، ويحفظ Muse بيانات الاعتماد في Secure Credentials Store.',
          'الموصِّلات المعتمدة في Muse Connector Platform تظهر في Settings ثم Connectors.',
        ],
        missing: [
          'أي ذكر لـMCP، أو لإضافة خادم بعنوانه. ولا يوجد نموذج لذلك في الإعدادات.',
          'تسجيل دخول إلى خادم تضيفه، أو الترويسة التي يُرسل فيها المفتاح.',
          'خطوات يمكن تكرارها: الموصِّل المخصّص يُنشأ في المحادثة، وتقول Meta إنها لا تراجع الموصِّلات المخصّصة.',
        ],
      },
      today: {
        body: 'لا توجد خطوات لـMuse نقدّمها. هذه هي الطرق الموثّقة اليوم.',
        points: [
          'استخدم الوكيل داخل tidlly. يكتب منشوراتك ويجدولها ويعرضها، دون أي ربط.',
          'استخدم أداة توثّق شركتها إضافة خادم MCP بعيد، مثل ChatGPT أو Claude أو Claude Code. لكل منها صفحة بالخطوات الدقيقة.',
          'من شيفرتك، استدعِ الواجهة البرمجية العامة لـ tidlly بالمفتاح من الإعدادات، API وMCP.',
        ],
      },
      methods: {},
      faq: [
        {
          title: 'هل يستطيع Muse جدولة منشورات في tidlly؟',
          content: 'ليس بطريقة موثّقة. صفحة مساعدة Meta تشرح موصِّلات مخصّصة ينشئها Muse في المحادثة، ولا تذكر MCP ولا عنوان خادم ولا تسجيل دخول. لذلك لا يذكر tidlly Muse ضمن طرق الربط.',
        },
        {
          title: 'هل أستطيع أن أطلب من Muse إنشاء موصِّل مخصّص لـ tidlly؟',
          content: 'تقول Meta إن Muse يستطيع كتابة موصِّل مخصّص لخدمة لها واجهة برمجية، وإنه يحفظ بيانات الاعتماد في Secure Credentials Store. لكنها لا تقدّم خطوات يمكن تكرارها هنا، وتقول إنها لا تراجع الموصِّلات المخصّصة. لذلك لا توجد في هذه الصفحة خطوات لـMuse.',
        },
        {
          title: 'هل tidlly موجود في قائمة Connectors في Muse؟',
          content: 'لا. تقول Meta إن الموصِّلات المعتمدة في Muse Connector Platform تظهر في Settings ثم Connectors، و tidlly غير مُدرج هناك.',
        },
        {
          title: 'كيف أجدول بالذكاء الاصطناعي في tidlly اليوم؟',
          content: 'استخدم الوكيل داخل tidlly، أو اربط أداة توثّق شركتها إضافة خادم MCP بعيد. لكل من ChatGPT وClaude وClaude Code صفحة بالخطوات.',
        },
      ],
    },
    manus: {
      title: 'Manus و tidlly: ما يوثّقه Manus اليوم | tidlly',
      description: 'يوثّق Manus إضافة خادم MCP بعنوانه، لكنه لا يذكر أين يوضع المفتاح أو تسجيل الدخول. طريق Custom API إلى الواجهة البرمجية العامة لـ tidlly، في أربع خطوات.',
      h1: 'Manus و tidlly',
      bullets: ['يوثّق Manus إضافة خادم MCP بعنوانه، دون خانة لبيانات الاعتماد', 'ويوثّق أيضًا حفظ مفتاح برمجي على هيئة Custom API', 'الخطوات هنا تستخدم هذا الطريق، إلى الواجهة البرمجية العامة لـ tidlly'],
      blurb: 'خطوات MCP غير واضحة، وطريق Custom API موثّق',
      stand: {
        summary:
          'يوثّق Manus إضافة خادم MCP خاص بك بعنوانه، لكن النموذج الذي يعرضه فيه اسم الخادم وعنوانه فقط، وصفحة المطوّرين تذكر المصادقة دون أن تبيّن أين توضع. لذلك لا يمكن كتابة طريق MCP إلى tidlly دون تخمين. لكن Manus يوثّق Custom API، أي مفتاحًا محفوظًا مع ملاحظة، وهذه الصفحة تعرض خطواته مع الواجهة البرمجية العامة لـ tidlly. ولا يذكر Manus كيف يرسل المفتاح، فاعتبر هذه الخطوات غير مؤكَّدة.',
        documented: [
          'إضافة خادم MCP بعنوانه: افتح Connectors، واختر Create ثم Add MCP by URL، وأدخل اسمًا وعنوان الخادم.',
          'قد يحتاج خادم MCP المخصّص مفتاحًا برمجيًا أو Bearer token أو بيانات اعتماد أخرى.',
          'حفظ مفتاح برمجي على هيئة Custom API: اسم للسرّ وقيمته، وملاحظة اختيارية عن طريقة استخدام Manus للواجهة البرمجية.',
        ],
        missing: [
          'أين يوضع المفتاح أو تسجيل الدخول عند إضافة خادم MCP بعنوانه. النموذج لا يعرض خانة للمصادقة ولا للترويسة ولا لنوع النقل.',
          'مسار واحد في القوائم. صفحة أخرى لدى Manus تذكر Settings ثم Integrations ثم Custom MCP Servers ثم Add Server.',
          'صيغة JSON التي ينتظرها خيار Import MCP by JSON. يذكر Manus الخيار دون أن يشرحه.',
          'كيف يُرسل سرّ Custom API إلى الواجهة البرمجية.',
        ],
      },
      today: {
        body: 'طريق MCP ليس موثّقًا بما يكفي لكتابته. أما طريق Custom API فموثّق، ولذلك تستدعي الخطوات أدناه الواجهة البرمجية العامة لـ tidlly لا خادم MCP.',
        points: [
          'احفظ مفتاح tidlly في Manus على هيئة Custom API، بالخطوات أدناه. لا يوثّق Manus كيف يرسل السرّ، ولذلك تطلب منه الملاحظة أن يستخدم ترويسة Authorization. اعتبر هذا الطريق غير مؤكَّد حتى تجرّبه.',
          'يقول Manus إن بعض الموصِّلات يعتمد على حسابك أو خطتك أو منطقتك.',
          'استخدم الوكيل داخل tidlly. يكتب منشوراتك ويجدولها ويعرضها، دون أي ربط.',
          'استخدم أداة توثّق شركتها إضافة خادم MCP بعيد، مثل ChatGPT أو Claude أو Claude Code. لكل منها صفحة بالخطوات الدقيقة.',
        ],
      },
      methods: {
        api: {
          label: 'الواجهة البرمجية العامة',
          how: 'Custom API بمفتاحك',
          steps: [
            'في tidlly، افتح الإعدادات، API وMCP، وانسخ مفتاحك البرمجي.',
            'في Manus، افتح Connectors، واختر Create ثم Custom API.',
            'اكتب له اسمًا، وأضف اسمًا للسرّ وقيمته (المفتاح)، وأضف ملاحظة عن طريقة استخدام Manus للواجهة البرمجية:',
            'بعد إضافته، اذكر tidlly في مهمة، مثل: ‎“Using tidlly, list my channels.”‎',
          ],
        },
      },
      faq: [
        {
          title: 'هل يستطيع Manus جدولة منشورات في tidlly؟',
          content: 'يوثّق Manus طريقًا إلى الواجهة البرمجية العامة لـ tidlly: أن تحفظ مفتاحك على هيئة Custom API مع ملاحظة عن طريقة استخدامه. لكنه لا يوثّق كيف يُرسل المفتاح، فهذا الطريق غير مؤكَّد حتى تجرّبه. أما طريق MCP فليس موثّقًا بدقة، ولذلك لا يذكر tidlly Manus ضمن طرق الربط عبر MCP.',
        },
        {
          title: 'لماذا لا أضيف خادم MCP في tidlly بعنوانه؟',
          content: 'نموذج Add MCP by URL في Manus يعرض اسم الخادم وعنوانه فقط. وخادم MCP في tidlly يحتاج تسجيل دخول أو مفتاحًا، ولا يوثّق Manus أين يوضع أي منهما، فتصبح الخطوات تخمينًا.',
        },
        {
          title: 'هل يحتاج المفتاح إلى كلمة Bearer قبله؟',
          content: 'لا. الواجهة البرمجية العامة لـ tidlly، على العنوان ‎{publicApi}/public/v1، تأخذ المفتاح كما هو في ترويسة Authorization. والملاحظة في الخطوات تقول ذلك، لأن Manus لا يوثّق كيف يرسل سرّ Custom API.',
        },
        {
          title: 'هل tidlly موجود في قائمة موصِّلات Manus؟',
          content: 'لا. tidlly غير مُدرج في أي متجر لتطبيقات الذكاء الاصطناعي. في Manus تضيفه بنفسك، على هيئة Custom API.',
        },
      ],
    },
    n8n: {
      title: 'n8n و tidlly: ما يوثّقه n8n اليوم | tidlly',
      description: 'توثيق MCP Client Tool في n8n ما زال يذكر SSE Endpoint فقط، فلا توجد خطوات MCP دقيقة. أما عقدة HTTP Request فتصل إلى الواجهة البرمجية العامة لـ tidlly في خمس خطوات.',
      h1: 'n8n و tidlly',
      bullets: ['توثيق MCP Client Tool في n8n يذكر SSE Endpoint فقط', 'عقدة HTTP Request موثّقة، مع المصادقة بالترويسة', 'الخطوات هنا تستخدم هذه العقدة مع الواجهة البرمجية العامة لـ tidlly'],
      blurb: 'خطوات MCP غير واضحة، وطريق HTTP Request موثّق',
      stand: {
        summary:
          'يوثّق n8n عقدة MCP Client Tool لعقدة AI Agent، مع المصادقة بـBearer وبالترويسة وبـOAuth2. لكن توثيقه يذكر معاملًا واحدًا هو SSE Endpoint، ولا يسمّي خيارًا لـstreamable HTTP، فكتابة خطوات MCP دقيقة تعني تخمين أسماء الخانات. أما عقدة HTTP Request فموثّقة كاملة، وهذه الصفحة تعرض خطواتها مع الواجهة البرمجية العامة لـ tidlly.',
        documented: [
          'تدعم عقدة MCP Client Tool المصادقة بـBearer وبترويسة عامة وبعدة ترويسات وبـOAuth2.',
          'مع OAuth2، يسجّل n8n Cloud نفسه عبر Dynamic Client Registration (DCR).',
          'عقدة HTTP Request تستعلم من أي تطبيق أو خدمة لها واجهة REST.',
          'بيانات اعتماد Header Auth تأخذ اسم الترويسة وقيمتها.',
        ],
        missing: [
          'خيار streamable HTTP في MCP Client Tool. توثيقها يذكر SSE Endpoint فقط.',
          'الخيارات المتاحة تحت Server Transport في عقدة MCP Client. التوثيق يسمّي الإعداد ولا يذكر خياراته.',
          'أسماء خانات تطابق العقدة الحالية، وهي ما تحتاجه خطوات MCP الدقيقة.',
        ],
      },
      today: {
        body: 'طريق MCP ليس موثّقًا بما يكفي لكتابته. أما عقدة HTTP Request فموثّقة، ولذلك تستدعي الخطوات أدناه الواجهة البرمجية العامة لـ tidlly لا خادم MCP.',
        points: [
          'استدعِ الواجهة البرمجية العامة لـ tidlly من عقدة HTTP Request، بالخطوات أدناه. يوضع المفتاح في ترويسة Authorization كما هو، دون كلمة Bearer قبله.',
          'وإن جرّبت MCP Client Tool مع ذلك، فتأكد أولًا أن العقدة تعرض Server Transport مضبوطًا على HTTP Streamable. توثيق n8n ما زال يصف خانة باسم SSE Endpoint.',
          'استخدم الوكيل داخل tidlly. يكتب منشوراتك ويجدولها ويعرضها، دون أي ربط.',
          'استخدم أداة توثّق شركتها إضافة خادم MCP بعيد، مثل Claude Code أو ChatGPT. لكل منهما صفحة بالخطوات الدقيقة.',
        ],
      },
      methods: {
        api: {
          label: 'الواجهة البرمجية العامة',
          how: 'عقدة HTTP Request بمفتاحك',
          steps: [
            'في tidlly، افتح الإعدادات، API وMCP، وانسخ مفتاحك البرمجي.',
            'في n8n، أضف عقدة HTTP Request.',
            'اضبط Method على GET، واجعل URL عنوان tidlly الذي يعرض قنواتك:',
            'اضبط Authentication على Generic Credential Type، واختر Header auth، وأنشئ بيانات الاعتماد بهذا الاسم (Name) وهذه القيمة (Value):',
            'شغّل العقدة، فتعيد قنواتك المربوطة. واستدعِ بقية عناوين ‎/public/v1 (المنشورات posts والوسائط media) بالطريقة نفسها.',
          ],
        },
      },
      faq: [
        {
          title: 'هل يستطيع n8n جدولة منشورات في tidlly؟',
          content: 'نعم، عبر الواجهة البرمجية العامة لـ tidlly. عقدة HTTP Request، ومفتاحك في بيانات اعتماد Header Auth، تستدعي ‎{publicApi}/public/v1، وبيانات الاعتماد نفسها تصلح لعناوين المنشورات والوسائط. هذه هي الواجهة البرمجية العامة، لا خادم MCP.',
        },
        {
          title: 'هل أستطيع استخدام MCP Client Tool في n8n مع tidlly؟',
          content: 'لا توجد خطوات دقيقة نقدّمها. توثيق n8n لهذه العقدة يذكر SSE Endpoint فقط، ولا يسمّي خيارًا لـstreamable HTTP. وإن جرّبتها، فتأكد أولًا أن العقدة تعرض Server Transport مضبوطًا على HTTP Streamable.',
        },
        {
          title: 'هل يحتاج المفتاح إلى كلمة Bearer قبله؟',
          content: 'لا. الواجهة البرمجية العامة لـ tidlly تأخذ المفتاح كما هو في ترويسة Authorization، فيكون Name في بيانات الاعتماد Authorization، وتكون Value المفتاح وحده.',
        },
        {
          title: 'من أين أحصل على المفتاح؟',
          content: 'من tidlly، في الإعدادات، API وMCP. وإن جدّدته هناك توقف المفتاح القديم فورًا، فحدّث بيانات الاعتماد في n8n.',
        },
      ],
    },
    cue: {
      title: 'Cue و tidlly: ما يوثّقه Cue اليوم | tidlly',
      description: 'يتصل Cue بالتطبيقات الموجودة في دليله فقط، و tidlly ليس منها. ما يقوله مركز مساعدة Cue، وكيف تجدول منشوراتك بالذكاء الاصطناعي في tidlly اليوم.',
      h1: 'Cue و tidlly',
      bullets: ['يتصل Cue بالتطبيقات الموجودة في دليله', 'tidlly غير مُدرج فيه', 'لا يوثّق مركز مساعدة Cue طريقة لإضافة خادم MCP خاص بك'],
      blurb: 'تطبيقات دليل Cue فقط',
      stand: {
        summary: 'يتصل Cue بالتطبيقات الموجودة في دليله فقط. و tidlly غير مُدرج فيه، ولا يوثّق مركز مساعدة Cue طريقة لإضافة خادم MCP أو مفتاح برمجي خاص بك. لذلك لا توجد طريقة موثّقة لاستخدام tidlly من Cue.',
        documented: [
          'تربط التطبيق من Apps في Cue، أو من Explore apps في Cue Desktop، وتكمل خطوات التفويض الخاصة به.',
          'Cue تطبيق وكيل ذكاء اصطناعي شخصي من Manus، ويستخدم حساب Manus نفسه.',
        ],
        missing: [
          'إضافة خادم MCP خاص بك بعنوانه.',
          'حفظ مفتاح برمجي مخصّص، أو إنشاء موصِّل مخصّص.',
          'هل الموصِّلات المخصّصة التي توثّقها Manus متاحة داخل Cue.',
        ],
      },
      today: {
        body: 'لا توجد خطوات لـCue نقدّمها. هذه هي الطرق الموثّقة اليوم.',
        points: [
          'استخدم الوكيل داخل tidlly. يكتب منشوراتك ويجدولها ويعرضها، دون أي ربط.',
          'استخدم أداة توثّق شركتها إضافة خادم MCP بعيد، مثل ChatGPT أو Claude أو Claude Code. لكل منها صفحة بالخطوات الدقيقة.',
          'من شيفرتك، استدعِ الواجهة البرمجية العامة لـ tidlly بالمفتاح من الإعدادات، API وMCP.',
        ],
      },
      methods: {},
      faq: [
        {
          title: 'هل يستطيع Cue جدولة منشورات في tidlly؟',
          content: 'ليس بطريقة موثّقة. مركز مساعدة Cue يشرح ربط التطبيقات من دليله فقط، و tidlly ليس في ذلك الدليل.',
        },
        {
          title: 'هل أستطيع إضافة خادم MCP في tidlly إلى Cue بنفسي؟',
          content: 'لا يوجد في مركز مساعدة Cue مقال عن إضافة خادم MCP خاص بك أو مفتاح برمجي مخصّص أو موصِّل مخصّص. ومن دونه لا توجد خطوات نقدّمها.',
        },
        {
          title: 'هل Cue هو Manus؟',
          content: 'Cue تطبيق وكيل ذكاء اصطناعي شخصي من Manus، ويستخدمان الحساب نفسه. توثّق Manus الموصِّلات المخصّصة، لكن مركز مساعدة Cue لا يذكر أنها متاحة في Cue.',
        },
        {
          title: 'كيف أجدول بالذكاء الاصطناعي في tidlly اليوم؟',
          content: 'استخدم الوكيل داخل tidlly، أو اربط أداة توثّق شركتها إضافة خادم MCP بعيد. لكل من ChatGPT وClaude وClaude Code صفحة بالخطوات.',
        },
      ],
    },
  },
};
