/* =========================================================================
   Glimpse Arabic / English toggle (store + admin)
   - Persists choice in localStorage ('glimpse_lang')
   - Switches html[lang] + html[dir] (RTL)
   - Translates static and JS-generated UI text via an exact-phrase map
   - Arabic glyphs use the matching Arabic face of the same English font
     through unicode-range @font-face aliases in assets/i18n.css
   ========================================================================= */
(function () {
  'use strict';

  var IS_ADMIN = /^\/admin(?:\.html|\/)?$/i.test(location.pathname);
  var LANG_KEY = IS_ADMIN ? 'glimpse_admin_lang' : 'glimpse_lang';
  var DICT = {
    /* ---------- Shared / nav ---------- */
    'Home': 'الرئيسية',
    'About': 'عنّا',
    'Shop': 'المتجر',
    'Shop Now': 'تسوّق الآن',
    'Contact': 'تواصل معنا',
    'Product': 'المنتج',
    'Checkout': 'إتمام الطلب',
    'Open cart': 'افتح السلة',
    'Your Cart': 'سلتك',
    'Your cart is empty.': 'سلتك فارغة.',
    'Add to Cart': 'أضف إلى السلة',
    'Add to cart': 'أضف إلى السلة',
    'Added ✓': 'تمت الإضافة ✓',
    'Buy Now': 'اشترِ الآن',
    'Out of Stock': 'نفدت الكمية',
    'Notify Me When Back': 'أخبرني عند التوفر',
    'Subtotal': 'المجموع الفرعي',
    'Shipping': 'الشحن',
    'Discount': 'الخصم',
    'Total': 'الإجمالي',
    'Apply': 'تطبيق',
    'Enter': 'إدخال',
    'Accept': 'موافق',
    'Got It': 'فهمت',
    'Close': 'إغلاق',
    'Cancel': 'إلغاء',
    'Confirm': 'تأكيد',
    'Save': 'حفظ',
    'Save changes': 'حفظ التغييرات',
    'Delete': 'حذف',
    'Edit': 'تعديل',
    'Add': 'إضافة',
    'Remove': 'إزالة',
    'Archive': 'أرشفة',
    'Archived': 'مؤرشف',
    'Restore': 'استعادة',
    'Back': 'رجوع',
    'Next': 'التالي',
    'Previous': 'السابق',
    'Loading…': 'جارٍ التحميل…',
    'Loading': 'جارٍ التحميل',
    'Error': 'خطأ',
    'Retry': 'إعادة المحاولة',
    'Yes': 'نعم',
    'No': 'لا',
    'All': 'الكل',
    'None': 'لا شيء',
    'Search': 'بحث',
    'Status': 'الحالة',
    'Price': 'السعر',
    'Quantity': 'الكمية',
    'Date': 'التاريخ',
    'Name': 'الاسم',
    'Phone': 'الهاتف',
    'Address': 'العنوان',
    'Payment': 'الدفع',
    'Order': 'الطلب',
    'Orders': 'ال طلبات',
    'Products': 'المنتجات',
    'Customers': 'العملاء',
    'Inventory': 'المخزون',
    'Analytics': 'التحليلات',
    'Settings': 'الإعدادات',
    'Dashboard': 'لوحة التحكم',
    'Discounts': 'الخصومات',
    'EGP': 'ج.م',
    'COD': 'الدفع عند الاستلام',
    'InstaPay': 'إنستاباي',
    'Instagram': 'إنستابجرام',
    'Unisex': 'للجنسين',
    'For Him': 'للرجال',
    'Eau de Parfum': 'أو دو بارفان',
    'Est. 2025': 'منذ 2025',
    'Since 2025': 'منذ 2025',
    'Glimpse Parfums': 'Glimpse Parfums',
    'Glimpse — Indulge in Luxury': 'Glimpse — انغمس في الفخامة',
    'Glimpse — Checkout': 'Glimpse — إتمام الطلب',
    'Glimpse — Admin': 'Glimpse — لوحة الإدارة',
    '+ 100 EGP shipping at checkout': '+ 100 ج.م شحن عند إتمام الطلب',
    'All rights reserved.': 'جميع الحقوق محفوظة.',
    '© 2026 Glimpse Parfums. All rights reserved.': '© 2026 Glimpse Parfums. جميع الحقوق محفوظة.',

    /* ---------- Storefront: home / sections ---------- */
    'INDULGE IN': 'انغمس في',
    'Luxury.': 'الفخامة.',
    'International-grade fragrance, made for the Egyptian market — premium oils, precise concentrations, and prices that don\'t ask you to compromise.': 'عطور بمعايير عالمية، صُمّمت للسوق المصري — زيوت فاخرة، تركيزات مدروسة، وأسعار لا تُجبرك على التنازل.',
    'International experience': 'تجربة عالمية',
    'High-end quality': 'جودة فائقة',
    'Affordable prices': 'أسعار مناسبة',
    'Every Glimpse Fragrance is on': 'كل عطور Glimpse',
    'One price.': 'سعر واحد.',
    'No codes. No exceptions. While stocks last.': 'بدون أكواد. بدون استثناءات. حتى نفاد الكمية.',
    'SAVE 300 EGP ON EACH PERFUME': 'وفّر 300 ج.م على كل عطر',
    'New Year Offer': 'عرض رأس السنة',
    'Shop the offer': 'تسوّق العرض',
    'limited New Year stock': 'كمية محدودة لرأس السنة',
    'Fan favourites': 'الأكثر مبيعًا',
    'Why choose': 'لماذا تختار',
    'You may also': 'قد يعجبك أيضًا',
    'this perfume': 'هذا العطر',
    'Premium fragrance, made for the Egyptian market. International quality, honest prices.': 'عطر فاخر صُمّم للسوق المصري. جودة عالمية وأسعار صادقة.',
    'Perfumes of the': 'عطور',
    'LASTS 10+ HRS On Clothes': 'يثبت 10+ ساعات على الملابس',
    'LASTS 24+ HRS On Clothes': 'يثبت 24+ ساعة على الملابس',
    'LASTS 48+ HRS On Clothes': 'يثبت 48+ ساعة على الملابس',
    'On Clothes': 'على الملابس',
    'On Skin': 'على البشرة',
    'are': 'هي',
    'identical to the originals': 'مطابقة للأصل',
    'of mint, citrus, and blackcurrant around you.': 'من النعناع والحمضيات والكشمش الأسود من حولك.',
    's powerful and elegant without smelling like a basic traditional oud.': 'قوي وأنيق من غير رائحة العود التقليدية المعتادة.',
    'Fragrance Notes': 'مكوّنات العطر',
    'When To Use': 'متى تستخدمه',
    'All seasons': 'كل الفصول',
    'Everyday use': 'للاستخدام اليومي',
    'Special occasions': 'للمناسبات الخاصة',
    'Performance': 'الأداء',
    'Longevity &': 'الثبات و',
    'Projection': 'الفوحان',
    'Feels Like': 'الإحساس',
    'At A Glance': 'نظرة سريعة',
    'Classic elegance': 'أناقة كلاسيكية',
    'Effortless charm': 'سحر تلقائي',
    'Understated power': 'قوة هادئة',
    'Luxurious oud': 'عود فاخر',
    'Rich & dark': 'غني وداكن',
    'Smooth & boozy': 'ناعم وداكن',
    'Warm & creamy': 'دافئ وكريمي',
    'Sweet & cozy': 'حلو ودافئ',
    'Crisp & cool': 'منعش وبارد',
    'Juicy apple': 'تفاح عصيري',
    'Juicy fruity opening': 'افتتاحية فاكهية عصيرية',
    'Luxurious finish': 'ختام فاخر',
    'Confidence': 'ثقة',
    'Freedom': 'حرية',
    'Escape': 'هروب',
    'Italian elegance': 'أناقة إيطالية',
    'Smart-casual': 'كاجوال أنيق',
    'Business': 'العمل',
    'Casual outings': 'الخروجات اليومية',
    'Evening': 'المساء',
    'Daytime': 'النهار',
    'Autumn': 'الخريف',
    'Spring': 'الربيع',
    'Summer': 'الصيف',
    'Winter': 'الشتاء',
    'Autumn & winter': 'الخريف والشتاء',
    'Summer nights': 'ليالي الصيف',
    'Evening & nighttime': 'المساء والليل',
    'Formal occasions': 'المناسبات الرسمية',
    'Romantic occasions': 'المناسبات الرومانسية',
    'Parties': 'الحفلات',
    'Weddings & formal events': 'الأعراس والمناسبات الرسمية',
    'Yacht': 'اليخوت',
    'Top': 'المقدمة',
    'Heart': 'القلب',
    'Base': 'القاعدة',
    'Amber': 'عنبر',
    'Ambrette Seeds': 'بذور الأمبريت',
    'Ambroxan': 'أمبروكسان',
    'Apple': 'تفاح',
    'Apricot': 'مشمش',
    'Basil': 'ريحان',
    'Bergamot': 'برغموت',
    'Black Currant': 'كشمش أسود',
    'Bourbon Vanilla': 'فانيلا بوربون',
    'Brandy': 'براندي',
    'Cardamom': 'هيل',
    'Cedarwood': 'خشب الأرز',
    'Chinese Black Tea': 'شاي أسود صيني',
    'Cinnamon': 'قرفة',
    'Citron': 'سيترون',
    'Figs': 'تين',
    'Fruity Notes': 'نوتات فاكهية',
    'Ginger': 'زنجبيل',
    'Grapefruit': 'جريب فروت',
    'Guaiac Wood': 'خشب الغاياك',
    'Lemon': 'ليمون',
    'Mandarin': 'يوسفي',
    'Mint': 'نعناع',
    'Moss': 'طحلب',
    'Musk': 'مسك',
    'Orange Blossom': 'زهر البرتقال',
    'Orange Zest': 'قشر البرتقال',
    'Passion Fruit / Exotic Fruity Accord': 'فاكهة الباشن / نوتة فاكهية غريبة',
    'Patchouli': 'باتشولي',
    'Pineapple': 'أناناس',
    'Praline': 'برالين',
    'Rum': 'رم',
    'Vanilla': 'فانيلا',
    'Vetiver': 'فيتيفر',
    'berries': 'توت',
    'blossom': 'زهر',
    'fig': 'تين',
    'ginger': 'زنجبيل',
    'lemon': 'ليمون',
    'orange': 'برتقال',
    'peach': 'خوخ',
    'pineapple': 'أناناس',
    'smooth': 'ناعم',
    'tea': 'شاي',
    'wood': 'خشب',
    'Previous image': 'الصورة السابقة',
    'Next image': 'الصورة التالية',
    'Decrease quantity': 'تقليل الكمية',
    'Increase quantity': 'زيادة الكمية',

    /* ---------- Storefront: checkout ---------- */
    'Order Confirmation': 'تأكيد الطلب',
    'Order Summary': 'ملخص الطلب',
    'Delivery Address': 'عنوان التوصيل',
    'Full Name': 'الاسم الكامل',
    'Your full name': 'اسمك الكامل',
    'Street, building, floor, city...': 'الشارع، العمارة، الدور، المدينة...',
    'Phone Number (WhatsApp)': 'رقم الهاتف (واتساب)',
    'e.g. 01XXXXXXXXX': 'مثال: 01XXXXXXXXX',
    'Alternative number': 'رقم بديل',
    'We\'ll contact you here — must have WhatsApp.': 'سنتواصل معك هنا — يجب أن يكون فيه واتساب.',
    'Payment Method': 'طريقة الدفع',
    'Cash on Delivery': 'الدفع عند الاستلام',
    'Pay in cash when your order arrives.': 'ادفع نقدًا عند وصول طلبك.',
    'InstaPay Transfer': 'تحويل إنستاباي',
    'Direct transfer via InstaPay application.': 'تحويل مباشر عبر تطبيق إنستاباي.',
    'InstaPay Payment Details': 'بيانات الدفع عبر إنستاباي',
    'InstaPay Address': 'عنوان إنستاباي',
    'Please transfer the total order amount to the following account:': 'يرجى تحويل إجمالي قيمة الطلب إلى الحساب التالي:',
    'After confirming your order, send a screenshot of your payment transfer to our Instagram page:': 'بعد تأكيد طلبك، أرسل لقطة شاشة لتحويل المبلغ إلى صفحتنا على إنستابجرام:',
    'You must send us on Instagram': 'يجب أن ترسل لنا على إنستابجرام',
    'a picture of the perfume as it haven\'t been used that much and the bottle and package are on their original state.': 'صورة للعطر مع عدم استخدامه كثيرًا، والزجاجة والعبوة بحالتها الأصلية.',
    'Return & Exchange Policy': 'سياسة الاستبدال والاسترجاع',
    'Website developed and designed by': 'تصميم وتطوير الموقع بواسطة',
    'Discount code': 'كود الخصم',
    'Enter a discount code.': 'أدخل كود الخصم.',
    'That code is not valid.': 'هذا الكود غير صالح.',
    'Could not check that code. Try again.': 'تعذّر التحقق من الكود. حاول مرة أخرى.',
    'That discount code cannot be used for this order.': 'لا يمكن استخدام هذا الكود لهذا الطلب.',
    'That discount code is no longer valid. Please remove it and try again.': 'هذا الكود لم يعد صالحًا. يرجى إزالته والمحاولة مجددًا.',
    'EGP off applied.': 'تم تطبيق خصم ج.م.',
    'Checking…': 'جارٍ التحقق…',
    'Confirm Order': 'تأكيد الطلب',
    'Placing Order…': 'جارٍ تسجيل الطلب…',
    'Continue Shopping': 'متابعة التسوق',
    'Add something to your cart first.': 'أضف منتجًا إلى سلتك أولًا.',
    'Order submission failed:': 'فشل إرسال الطلب:',
    'Please fill out all required fields.': 'يرجى تعبئة جميع الحقول المطلوبة.',
    'Please enter your full name': 'يرجى إدخال اسمك الكامل',
    'Please enter a valid address': 'يرجى إدخال عنوان صحيح',
    'Valid phone number required': 'يرجى إدخال رقم هاتف صحيح',
    'Sorry, we could not place your order. Please try again.': 'عذرًا، تعذّر تسجيل طلبك. يرجى المحاولة مرة أخرى.',
    'Sorry, we could not reach the server. Please check your connection and try again.': 'عذرًا، تعذّر الاتصال بالخادم. يرجى التحقق من اتصالك والمحاولة مرة أخرى.',
    'Sorry — one of your items just went out of stock. Please review your cart and try again.': 'عذرًا — نفدت كمية أحد المنتجات في سلتك. يرجى مراجعة السلة والمحاولة مرة أخرى.',
    'Note:': 'ملاحظة:',
    'Any perfume.': 'أي عطر.',
    'Money': 'المبلغ',
    'Month': 'الشهر',
    'None provided': 'غير مُدخل',
    'Success!': 'تم بنجاح!',
    'Your order has been confirmed.': 'تم تأكيد طلبك.',

    /* ---------- Admin ---------- */
    'Store admin': 'إدارة المتجر',
    'Welcome': 'أهلًا',
    'back': 'بعودتك',
    'Welcome back': 'أهلًا بعودتك',
    'Sign in to manage products, orders, stock and analytics.': 'سجّل الدخول لإدارة المنتجات والطلبات والمخزون والتحليلات.',
    'Admin password': 'كلمة مرور الإدارة',
    'Enter your password': 'أدخل كلمة المرور',
    'Sign in': 'تسجيل الدخول',
    'Signing in…': 'جارٍ تسجيل الدخول…',
    'Sign in failed.': 'فشل تسجيل الدخول.',
    '⏻ Sign out': '⏻ تسجيل الخروج',
    '↗ View storefront': '↗ عرض المتجر',
    'Manage': 'الإدارة',
    'Menu': 'القائمة',
    'Store performance at a glance': 'نظرة سريعة على أداء المتجر',
    'Every order, customer and fulfilment status': 'كل الطلبات والعملاء وحالات التنفيذ',
    'Create, edit and publish your catalogue': 'أنشئ وعدّل وانشر كتالوجك',
    'Hidden stock control — never shown to customers': 'التحكم في المخزون الداخلي — لا يظهر للعملاء',
    'Promo codes applied at checkout': 'أكواد الخصم المطبّقة عند إتمام الطلب',
    'Everyone who has ordered from the store': 'كل من طلب من المتجر',
    'Traffic, behaviour and conversion': 'الزيارات والسلوك والتحويل',
    'Store, shipping, stock and security': 'المتجر والشحن والمخزون والأمان',
    'Glimpse Parfums · Internal use only': 'Glimpse Parfums · للاستخدام الداخلي فقط',
    'New product': 'منتج جديد',
    'Edit product': 'تعديل المنتج',
    'New discount': 'خصم جديد',
    'Create product': 'إنشاء منتج',
    'Create discount': 'إنشاء خصم',
    'Edit discount': 'تعديل الخصم',
    'Store name': 'اسم المتجر',
    'Store email': 'بريد المتجر',
    'Support phone': 'هاتف الدعم',
    'Instagram handle': 'حساب إنستابجرام',
    'Currency': 'العملة',
    'Shipping fee (EGP)': 'رسوم الشحن (ج.م)',
    'Free shipping over (EGP)': 'شحن مجاني فوق (ج.م)',
    '0 disables free shipping': 'الصفر يعطّل الشحن المجاني',
    'Dashboard alert level': 'مستوى تنبيه لوحة التحكم',
    'Change password': 'تغيير كلمة المرور',
    'Enter your current password.': 'أدخل كلمة المرور الحالية.',
    'At least 8 characters': '8 أحرف على الأقل',
    'New password must be at least 8 characters.': 'كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل.',
    'New passwords do not match.': 'كلمتا المرور الجديدتان غير متطابقتين.',
    'Password changed.': 'تم تغيير كلمة المرور.',
    'Current password': 'كلمة المرور الحالية',
    'New password': 'كلمة المرور الجديدة',
    'Confirm new password': 'تأكيد كلمة المرور الجديدة',
    'Settings saved.': 'تم حفظ الإعدادات.',
    'Product name': 'اسم المنتج',
    'Price (EGP)': 'السعر (ج.م)',
    'Old price (EGP)': 'السعر القديم (ج.م)',
    'Old price': 'السعر القديم',
    'Badge': 'الشارة',
    'Inspired by': 'مستوحى من',
    'Inspired image URL': 'رابط الصورة المستوحاة',
    'Size line': 'سطر الحجم',
    'Feels like': 'الإحساس',
    'When to use': 'متى تستخدمه',
    'Images': 'الصور',
    'Sort order': 'ترتيب العرض',
    'Stock limit': 'حد المخزون',
    'Visible to customers': 'ظاهر للعملاء',
    'Used in labels only': 'يُستخدم في التسميات فقط',
    'Clothes label': 'تسمية الملابس',
    'Clothes percent': 'نسبة الملابس',
    'Clothes longevity text': 'نص ثبات الملابس',
    'Skin label': 'تسمية البشرة',
    'Skin percent': 'نسبة البشرة',
    'Projection label': 'تسمية الفوحان',
    'Projection dots (0–4)': 'نقاط الفوحان (0–4)',
    'Comparison badge text': 'نص شارة المقارنة',
    'Product created.': 'تم إنشاء المنتج.',
    'Product saved.': 'تم حفظ المنتج.',
    'Product deleted.': 'تم حذف المنتج.',
    'Product archived.': 'تم أرشفة المنتج.',
    'Product restored.': 'تمت استعادة المنتج.',
    'Product not found.': 'المنتج غير موجود.',
    'Price must be greater than 0.': 'يجب أن يكون السعر أكبر من 0.',
    'Value must be greater than 0.': 'يجب أن تكون القيمة أكبر من 0.',
    'Percentage cannot exceed 100.': 'لا يمكن أن تتجاوز النسبة 100.',
    'Uploading': 'جارٍ الرفع',
    'Uploaded': 'تم الرفع',
    'Compressing': 'جارٍ الضغط',
    'Upload failed': 'فشل الرفع',
    'Could not read that image.': 'تعذّرت قراءة هذه الصورة.',
    'https://… or assets/file.webp': 'https://… أو assets/file.webp',
    'assets/originals/althair.webp or an uploaded URL': 'assets/originals/althair.webp أو رابط مرفوع',
    'Discount code is required.': 'كود الخصم مطلوب.',
    'Across all products': 'على كل المنتجات',
    'At or below': 'أو أقل',
    'Discount created.': 'تم إنشاء الخصم.',
    'Discount saved.': 'تم حفظ الخصم.',
    'Discount deleted.': 'تم حذف الخصم.',
    'Discount activated.': 'تم تفعيل الخصم.',
    'Discount paused.': 'تم إيقاف الخصم مؤقتًا.',
    'Delete the code': 'حذف الكود',
    'All customer orders': 'كل طلبات العملاء',
    'Order updated.': 'تم تحديث الطلب.',
    'Order deleted.': 'تم حذف الطلب.',
    'Order cancelled — stock returned.': 'تم إلغاء الطلب — أُعيد المخزون.',
    'Delete this order permanently? Stock will be returned if it was not cancelled.': 'هل تريد حذف هذا الطلب نهائيًا؟ سيُعاد المخزون إذا لم يكن مُلغى.',
    'Cancel this order and return its items to stock?': 'هل تريد إلغاء هذا الطلب وإعادة منتجاته إلى المخزون؟',
    'permanently? Past orders are kept.': 'نهائيًا؟ تُحتفظ بالطلبات السابقة.',
    'Stock updated.': 'تم تحديث المخزون.',
    'Out of stock': 'نفدت الكمية',
    'Low stock': 'مخزون منخفض',
    'Low stock threshold': 'حد تنبيه المخزون المنخفض',
    'Units remaining': 'الوحدات المتبقية',
    'Units sold': 'الوحدات المباعة',
    'Remaining': 'المتبقي',
    'Sold': 'مباع',
    'In stock': 'متوفر',
    'Confirmed': 'مؤكد',
    'Cancelled': 'ملغى',
    'Delivered': 'مُسلّم',
    'Shipped': 'تم الشحن',
    'Draft': 'مسودة',
    'Paid': 'مدفوع',
    'Pending': 'قيد الانتظار',
    'Customer': 'العميل',
    'Revenue': 'الإيرادات',
    'Revenue (EGP)': 'الإيرادات (ج.م)',
    'Average order': 'متوسط الطلب',
    'Avg. per customer': 'متوسط لكل عميل',
    'Lifetime value': 'القيمة العمرية',
    'Lifetime, from the database': 'الإجمالي من قاعدة البيانات',
    'First order': 'أول طلب',
    'Last order': 'آخر طلب',
    'More than one order': 'أكثر من طلب',
    'Repeat customers': 'العملاء المتكررون',
    'Unique phone numbers': 'أرقام هواتف فريدة',
    'Spent': 'المنفق',
    'Customers exported.': 'تم تصدير العملاء.',
    'Orders exported.': 'تم تصدير الطلبات.',
    'Products exported.': 'تم تصدير المنتجات.',
    'Export CSV': 'تصدير CSV',
    'Search name or phone…': 'ابحث بالاسم أو رقم الهاتف…',
    'Search order number, name or phone…': 'ابحث برقم الطلب أو الاسم أو الهاتف…',
    'Search products…': 'ابحث في المنتجات…',
    'Move up': 'تحريك لأعلى',
    'Move down': 'تحريك لأسفل',
    'Page views': 'مشاهدات الصفحات',
    'Sessions': 'الجلسات',
    'Bounce rate': 'معدل الارتداد',
    'Avg. dwell': 'متوسط مدة البقاء',
    'Conversion': 'التحويل',
    'Checkout starts': 'بدء إتمام الطلب',
    'Checkout started': 'بدأ إتمام الطلب',
    'Purchases': 'عمليات الشراء',
    'Purchased': 'تم الشراء',
    'Add to cart': 'أضف إلى السلة',
    'Added to cart': 'أُضيف إلى السلة',
    'Home Page': 'الصفحة الرئيسية',
    'Compared with previous': 'مقارنة بالسابق',
    'Loading dashboard…': 'جارٍ تحميل لوحة التحكم…',
    'Loading orders…': 'جارٍ تحميل الطلبات…',
    'Loading products…': 'جارٍ تحميل المنتجات…',
    'Loading product…': 'جارٍ تحميل المنتج…',
    'Loading inventory…': 'جارٍ تحميل المخزون…',
    'Loading discounts…': 'جارٍ تحميل الخصومات…',
    'Loading customers…': 'جارٍ تحميل العملاء…',
    'Loading analytics…': 'جارٍ تحميل التحليلات…',
    'Loading settings…': 'جارٍ تحميل الإعدادات…',
    'Saving…': 'جارٍ الحفظ…',
    'Changing…': 'جارٍ التغيير…',
    'Phone number copied.': 'تم نسخ رقم الهاتف.',
    'Could not copy.': 'تعذّر النسخ.',
    'Could not reach the server. Check your connection.': 'تعذّر الاتصال بالخادم. تحقق من اتصالك.',
    'Your session expired. Please sign in again.': 'انتهت جلستك. يرجى تسجيل الدخول مجددًا.',
    'Unauthorized': 'غير مصرّح',
    'Request failed (': 'فشل الطلب (',
    'Unknown': 'غير معروف',
    'Refresh': 'تحديث',
    'Today': 'اليوم',
    '7 days': '7 أيام',
    '30 days': '30 يومًا',
    '12 months': '12 شهرًا',
    'Lifetime': 'الإجمالي',
    'days': 'أيام',
    'hour': 'ساعة',
    'hours': 'ساعات',
    'units': 'وحدات',
    'views': 'مشاهدات'
  };

  /* Fix a typo-safe alias */
  DICT['Orders'] = 'الطلبات';

  /* New cart / free-shipping / trust-bar phrases */
  DICT['Free shipping on 2+ bottles'] = 'شحن مجاني على 2+ زجاجة';
  DICT['Free Shipping on 2+ bottles'] = 'شحن مجاني على 2+ زجاجة';
  DICT['100 EGP flat shipping · Free on 2+ bottles'] = '100 ج.م شحن ثابت · مجاني عند 2+ زجاجة';
  DICT['3-Day return · 14-day exchange'] = 'استرجاع خلال 3 أيام · استبدال خلال 14 يومًا';
  DICT['COD & InstaPay across Egypt'] = 'الدفع عند الاستلام وإنستا باي في كل مصر';
  DICT['Free shipping on'] = 'شحن مجاني على';
  DICT['Free Shipping'] = 'شحن مجاني';
  DICT['on 2+ bottles'] = 'على 2+ زجاجة';
  DICT['3-Day'] = '3 أيام';
  DICT['return · 14-day exchange'] = 'استرجاع · استبدال خلال 14 يومًا';
  DICT['Verified Feedback'] = 'آراء موثّقة';
  DICT['Verified Customer'] = 'عميل موثّق';

  /* Long-form paragraph translations (whitespace-normalized keys) */
  DICT['Glimpse was founded in 2025 to bring Egyptian customers an international, luxurious fragrance experience — premium, high-concentration Eau de Parfums made with the highest-quality oils sourced in the Middle East, blended by professional perfumers using English alcohol at precisely the right percentages. The result is the best experience we can offer, at prices that make sense.'] = 'تأسست Glimpse عام 2025 لتقدّم للعملاء في مصر تجربة عطرية عالمية فاخرة — أو دو بارفان عالي التركيز مصنوع من أجود الزيوت المستخلصة من الشرق الأوسط، وممزوجة بواسطة خبراء عطورين باستخدام كحول إنجليزي بنسب مدروسة بدقة. النتيجة هي أفضل تجربة نستطيع تقديمها بأسعار منطقية.';
  DICT['Our customers are special as our products, so anyone can refund the order after 3 days of receiving the order and get the perfume’s value back, or exchange it within 14 days and pay for the shipping only.'] = 'عملاؤنا مميزون مثل منتجاتنا، لذا يمكن لأي شخص استرجاع الطلب بعد 3 أيام من استلامه والحصول على قيمة العطر، أو استبداله خلال 14 يومًا مع دفع رسوم الشحن فقط.';
  DICT["It's a rich, dark oud fragrance with a surprisingly juicy fruity opening. You get that exotic fruity sweetness first, then the oud starts becoming more prominent, giving it a deep, woody and luxurious character. As it dries down, amber and vanilla make it warmer, smoother and slightly sweet. It's powerful and elegant without smelling like a basic traditional oud."] = 'عطر عود غني وداكن بافتتاحية فاكهية عصيرية مفاجئة. تشعر أولًا بحلاوة الفاكهة الغريبة، ثم يبدأ العود بالظهور بقوة ليمنحه طابعًا عميقًا وخشبيًا فاخرًا. ومع جفافه، يضيف العنبر والفانيلا دفئًا ونعومة وحلاوة خفيفة. إنه قوي وأنيق من غير رائحة العود التقليدية المعتادة.';
  DICT["This is what Portofino feels like."] = "هذا هو إحساس بورتوفينو.";
  DICT["A private yacht waiting by the shore, crisp linen against your skin, and the warm breeze of an endless summer."] = "يخت خاص ينتظر على الشاطئ، كتان ناعم يلامس بشرتك، ونسيم دافئ من صيف لا ينتهي.";
  DICT["Portofino is fresh, magnetic, and undeniably refined. It leaves behind the kind of scent that turns heads without asking for attention — clean, sophisticated, and effortlessly seductive."] = "بورتوفينو عطر منعش وجذاب وأنيق بلا شك. يترك أثرًا يلفت الأنظار دون أن يطلب الاهتمام — نظيف، راقٍ، وآسر بسلاسة.";
  DICT["A fruity, herbal escape layered with fig, black currant, and apricot over a soft basil base. Tropical Chill is easy, warm-weather luxury — vivid without being loud."] = "هروب فاكهي عشبي يجمع بين التين والكشمش الأسود والمشمش فوق قاعدة ناعمة من الريحان. تروبيكال تشيل فخامة خفيفة لأجواء الطقس الدافئ — حيّ من دون أن يكون صاخبًا.";
  DICT["Cold Fire is our take on a modern classic — a citrus-woody signature built for a man who wants to look put together without trying too hard."] = "كولد فاير هو رؤيتنا لكلاسيكي عصري — توقيع حمضي خشبي صُمّم لرجل يريد أن يبدو أنيقًا من دون أن يبدو متكلّفًا.";
  DICT["It opens sharp and confident, a burst of grapefruit that settles into a warm, spiced heart. What lingers is deep, smooth, and unmistakably refined — the kind of scent that belongs at the office as much as it does at a summer wedding."] = "يفتتح بجرأة وثقة مع انفجار من الجريب فروت يستقر على قلب دافئ متبّل. وما يبقى أثره عميقًا وناعمًا وأنيقًا بوضوح — عطر يليق بالعمل كما يليق بحفل زفاف صيفي.";
  DICT["Imagine biting into a fresh, crisp apple straight out of the fridge, then mixing that freshness with the smooth, slightly boozy smell of apple brandy. There's a cool citrus opening, followed by juicy apple and warm cedarwood. As it dries down, smooth vanilla makes it clean, balanced, and refined."] = "تخيّل قضمة تفاحة طازجة مقرمشة مباشرة من الثلاجة، ثم تمزج هذه النضارة برائحة براندي التفاح الناعمة والمائلة للدفء الكحولي. افتتاحية حمضية باردة تليها تفاحة عصيرية وخشب أرز دافئ. ومع جفافه، تمنح الفانيلا الناعمة العطر نظافةً وتوازنًا وأناقة.";
  DICT["It's a warm, creamy vanilla fragrance with a fresh citrus opening. At first you get bright bergamot and mandarin with a little aromatic spice, then the cinnamon and orange blossom come through. As it dries down, the vanilla becomes the star—smooth, slightly sweet and almost caramel-like, with praline and soft woods giving it a rich, luxurious finish."] = "عطر فانيلا دافئ وكريمي بافتتاحية حمضية منعشة. في البداية تشعر بالبرغموت واليوسفي المشرقين مع لمسة من التوابل العطرية، ثم تظهر القرفة وزهر البرتقال. ومع جفافه، تصبح الفانيلا هي البطلة — ناعمة، حلوة قليلًا وقريبة من الكراميل، مع البرالين والأخشاب الناعمة التي تمنحه خاتمة غنية فاخرة.";
  DICT['Projects for 5–9 hours — a noticeable oud-and-fruit trail that stays present well into the wear, then settles into a warm amber-vanilla skin scent.'] = 'يفوح لمدة 5–9 ساعات — أثر واضح من العود والفاكهة يبقى حاضرًا طوال الارتداء، ثم يستقر على رائحة عنبر وفانيلا دافئة على البشرة.';

  var PREFIX_RULES = [
    ['Inspired by ', 'مستوحى من '],
    ['Lasts and projects better than the original fragrance (', 'يثبت ويفوح أفضل من العطر الأصلي ('],
    ['Based on aggregated reviews of the original fragrance (', 'بناءً على مراجعات العطر الأصلي ('],
    ['Projects for ', 'يفوح لمدة ']
  ];
  /* Final leftovers: split heading, Ambroxan tip, ingredient note, accessibility labels */
  DICT['Good to know — the Ambroxan Effect:'] = 'من الجيد أن تعرف — تأثير الأمبروكسان:';
  DICT['Cold Fire relies heavily on ambroxan, so some people experience anosmia (nose-blindness) to it over time — meaning you might stop smelling it on yourself while others around you can still detect a strong scent trail.'] = 'يعتمد كولد فاير بشكل كبير على الأمبروكسان، لذلك قد يصاب بعض الأشخاص بـ«عمى الأنف» تجاهه مع الوقت — أي أنك قد تتوقف عن شمّه على نفسك بينما يظل من حولك يلتقطون أثرًا عطريًا قويًا.';
  DICT['Oud — the dominant character'] = 'العود — الطابع الغالب';
  DICT['Add another'] = 'أضف منتجًا آخر';
  DICT['Order Confirmed'] = 'تم تأكيد طلبك';
  DICT['Transfer your order total to the account below:'] = 'حوّل إجمالي طلبك إلى الحساب أدناه:';
  DICT['Copy'] = 'نسخ';
  DICT['Copied'] = 'تم النسخ';
  DICT['Close cart'] = 'إغلاق السلة';
  DICT['Tap to zoom'] = 'اضغط للتكبير';
  DICT['5 out of 5 stars'] = '5 من 5 نجوم';
  DICT['Previous image'] = 'الصورة السابقة';
  DICT['Next image'] = 'الصورة التالية';
  DICT['Decrease quantity'] = 'تقليل الكمية';
  DICT['Increase quantity'] = 'زيادة الكمية';
  DICT['Go to image 1'] = 'الانتقال إلى الصورة 1';
  DICT['Go to image 2'] = 'الانتقال إلى الصورة 2';
  DICT['Go to image 3'] = 'الانتقال إلى الصورة 3';
  DICT['Add to cart'] = 'أضف إلى السلة';
  ['Tropical Chill', 'Oud Al-Ameer', 'Chilled Apple', 'Bold & Sweet', 'Portofino', 'Cold Fire'].forEach(function (name) {
    DICT['Add ' + name + ' to cart'] = 'أضف ' + name + ' إلى السلة';
  });

  DICT["For the first 3–5 hours it projects at a moderate, noticeable level, leaving a fresh citrus-spicy trail around you, before settling into a soft, clean skin scent built on ambroxan and black tea."] = "خلال أول 3–5 ساعات يفوح بدرجة متوسطة وملحوظة، تاركًا أثرًا منعشًا من الحمضيات والتوابل من حولك، قبل أن يستقر على رائحة بشرة ناعمة ونظيفة مبنية على الأمبروكسان والشاي الأسود.";
  DICT["Projects at a moderate level for the first 3–5 hours, filling an airy \"scent bubble\" of mint, citrus, and blackcurrant around you."] = "يفوح بدرجة متوسطة خلال أول 3–5 ساعات، مكوّنًا «فقاعة عطرية» خفيفة من النعناع والحمضيات والكشمش الأسود من حولك.";
  DICT["Projects at a strong level for 8–9 hours — noticeable without being overly loud, and performs especially well in warm weather."] = "يفوح بدرجة قوية لمدة 8–9 ساعات — ملحوظ من دون أن يكون صاخبًا، ويعمل بشكل مميز خاصة في الطقس الدافئ.";
  DICT["Projects for 5–9 hours — a noticeable oud-and-fruit trail that stays present well into the wear, then settles into a warm amber-vanilla skin scent."] = "يفوح لمدة 5–9 ساعات — أثر واضح من العود والفاكهة يبقى حاضرًا معظم أيام ارتدائه، ثم يستقر على رائحة بشرة دافئة من العنبر والفانيلا.";
  DICT["For the first 5–7 hours it projects at a moderate, noticeable level, before settling into a soft, clean skin scent built on apple, vanilla and clean woods."] = "خلال أول 5–7 ساعات يفوح بدرجة متوسطة وملحوظة، قبل أن يستقر على رائحة بشرة ناعمة ونظيفة مبنية على التفاح والفانيلا والأخشاب النظيفة.";
  DICT["For the first 5–7 hours it projects at a moderate, noticeable level, before settling into a soft, creamy skin scent built on vanilla, praline and soft woods."] = "خلال أول 5–7 ساعات يفوح بدرجة متوسطة وملحوظة، قبل أن يستقر على رائحة بشرة ناعمة وكريمية مبنية على الفانيلا والبرالين والأخشاب الناعمة.";

  var SUFFIX_RULES = [
    [' and our own wear testing.', ' واختباراتنا الخاصة.']
  ];

  /* Remaining storefront phrases visible in Arabic (fragments & dynamic data) */
  DICT['FREE SHIPPING'] = 'شحن مجاني';
  DICT['FREE shipping'] = 'شحن مجاني';
  DICT['Street, building, floor, city, governorate...'] = 'الشارع، العمارة، الدور، المدينة، المحافظة...';
  DICT['What our'] = 'ماذا يقول';
  DICT['clients'] = 'عملاؤنا';
  DICT['say.'] = 'عنّا.';
  DICT['say'] = 'عنّا';
  DICT['like'] = ' ';
  DICT['Instagram'] = 'إنستابجرام';

  /* Phrase-level replacements for split inline nodes and JS-generated text.
     Perfume names and 'Eau de Parfum' are intentionally left untouched. */
  var SUBSTRING_RULES = [
    ['on 2+ bottles (100 EGP single bottle)', 'على 2+ زجاجة (100 ج.م للزجاجة الواحدة)'],
    ['Free shipping on 2+ bottles', 'شحن مجاني على 2+ زجاجة'],
    ['Free shipping applied', 'تم تطبيق الشحن المجاني'],
    ['Free shipping 2+', 'شحن مجاني عند 2+'],
    ['Free shipping on', 'شحن مجاني على'],
    ['Free shipping', 'شحن مجاني'],
    ['FREE SHIPPING', 'شحن مجاني'],
    ['FREE shipping', 'شحن مجاني'],
    ['more bottles', 'زجاجات إضافية'],
    ['more bottle', 'زجاجة إضافية'],
    ['2+ bottles', '2+ زجاجة'],
    ['100 EGP flat shipping · Free on 2+ bottles', '100 ج.م شحن ثابت · مجاني عند 2+ زجاجة'],
    ['100 EGP flat shipping', '100 ج.م شحن ثابت'],
    ['EGP shipping · Free on 2+ bottles', 'ج.م شحن · مجاني عند 2+ زجاجة'],
    ['EGP shipping at checkout', 'ج.م شحن عند إتمام الطلب'],
    ['3-Day Return · 14-Day Exchange · 2–4 Days Delivery Across Egypt', 'استرجاع خلال 3 أيام · استبدال خلال 14 يومًا · توصيل خلال 2–4 أيام في كل مصر'],
    ['& 14-day exchange guarantee', 'واستبدال خلال 14 يومًا بضمان'],
    ['3-day return', 'استرجاع خلال 3 أيام'],
    ['Cash on Delivery & InstaPay · 2–4 days delivery across Egypt', 'الدفع عند الاستلام وإنستاباي · توصيل خلال 2–4 أيام في كل مصر'],
    ['Cash on Delivery & InstaPay', 'الدفع عند الاستلام وإنستاباي'],
    ['Pay in cash when your order arrives — no extra fees.', 'ادفع نقدًا عند وصول طلبك — بدون رسوم إضافية.'],
    ['We stand behind every bottle. You can return your order', 'نضمن جودة كل زجاجة. يمكنك استرجاع طلبك'],
    ['of delivery for a full refund of the perfume’s value, or exchange it', 'من الاستلام للحصول على استرداد كامل لقيمة العطر، أو استبداله'],
    ['(shipping fee only).', '(برسوم الشحن فقط).'],
    ['within 3 days', 'خلال 3 أيام'],
    ['within 14 days', 'خلال 14 يومًا'],
    ['Simply message us on Instagram', 'ما عليك سوى مراسلتنا على إنستابجرام'],
    ['with a photo showing the bottle has been lightly tested and remains in its original packaging.', 'بصورة تُظهر أن الزجاجة جُرّبت بشكل خفيف وما زالت في عبوتها الأصلية.'],
    ['90%+ Smell Similarity', 'تشابه 90%+ في الرائحة'],
    ['Longevity & Projection Similarity to the original fragrance', 'تشابه الثبات والفوحان مع العطر الأصلي'],
    ['— the dominant character', '— الطابع الغالب'],
    ['Perfect for special occasions', 'مثالي للمناسبات الخاصة'],
    ['Second Phone (Optional)', 'رقم هاتف بديل (اختياري)'],
    ['Browse perfumes', 'تصفّح العطور'],
    ['50 ML', '50 مل'],
    ['Unisex', 'للجنسين'],
    ['For Him', 'للرجال'],
    [' HRS', ' ساعات'],
    [' EGP', ' ج.م'],
    ['Add ', 'أضف '],
    [' for ', ' للحصول على '],
  ];


  /* Admin is natively Arabic (RTL); reverse map switches it to English without
     changing the RTL layout. */
  var ADMIN_REV = {
    'لوحة إدارة المتجر': 'Store admin',
    'مرحبًا بعودتك': 'Welcome back',
    'سجّل الدخول لإدارة المنتجات، الطلبات، المخزون، أكواد الخصم، وتحليلات الموقع بالكامل.': 'Sign in to manage products, orders, stock, discount codes and full website analytics.',
    'كلمة مرور الإدارة': 'Admin password',
    'أدخل كلمة المرور': 'Enter your password',
    'تسجيل الدخول': 'Sign in',
    'تسجيل الخروج': 'Sign out',
    '⏻ تسجيل الخروج': '⏻ Sign out',
    '↗ فتح المتجر الرئيسي': '↗ View storefront',
    'Glimpse Parfums · للاستخدام الداخلي فقط': 'Glimpse Parfums · Internal use only',
    'Glimpse — لوحة التحكم': 'Glimpse — Admin',
    'إغلاق': 'Close',
    'إلغاء': 'Cancel',
    'حفظ': 'Save',
    'حفظ التعديلات': 'Save changes',
    'حفظ الإعدادات': 'Save settings',
    'حفظ كل الإعدادات': 'Save all settings',
    'إضافة': 'Add',
    'تعديل': 'Edit',
    'حذف': 'Delete',
    'تحديث': 'Refresh',
    'تحديث البيانات': 'Update',
    'نسخ': 'Copy',
    'معاينة': 'Preview',
    'بحث': 'Search',
    'عرض الكل': 'View all',
    'الكل': 'All',
    'الرئيسية': 'Dashboard',
    'الطلبات': 'Orders',
    'المنتجات': 'Products',
    'المخزون': 'Inventory',
    'أكواد الخصم': 'Discounts',
    'العملاء': 'Customers',
    'تحليلات الموقع': 'Analytics',
    'تحليلات الموقع الشاملة': 'Full site analytics',
    'إعدادات المتجر': 'Store settings',
    'لوحة التحكم': 'Dashboard',
    'الإدارة': 'Manage',
    'الإعدادات': 'Settings',
    'القائمة': 'Menu',
    'ملخص سريع لأداء المتجر والمبيعات': 'Quick overview of store performance and sales',
    'متابعة كل طلبات الموقع والطلبات اليدوية وحالات الشحن': 'Track all website orders, manual orders and shipping statuses',
    'إضافة وتعديل وترتيب ونشر عطور المتجر': 'Create, edit, reorder and publish your fragrances',
    'إدارة الكميات المخفية — العملاء يرون فقط متوفر أو نفد': 'Manage hidden stock — customers only see in stock or out of stock',
    'إنشاء وإدارة الكوبونات والعروض عند الدفع': 'Create and manage coupon codes and checkout offers',
    'سجل كل عملاء المتجر وتفاصيل طلباتهم': 'Record of every customer and their order details',
    'متابعة كل حركة وزيارة وتحويل على الموقع الرئيسي': 'Track every event, visit and conversion on the storefront',
    'الشحن، الشحن المجاني، إنستا باي، الإعلان، والأمان': 'Shipping, free shipping, InstaPay, announcement and security',
    'معلومات النظام والأمان': 'System and security info',
    'بيانات المتجر والإعلان العلوي': 'Store details and top announcement',
    'إعدادات الشحن والمخزون': 'Shipping and stock settings',
    'الأداء والثبات والمقارنة': 'Performance, longevity and comparison',
    'الهرم العطري والأجواء': 'Fragrance pyramid and vibe',
    'النشر والترتيب': 'Publishing and ordering',
    'التسعير': 'Pricing',
    'التفاصيل': 'Details',
    'الاستخدام': 'Usage',
    'إجراءات': 'Actions',
    'إجراءات إضافية': 'More actions',
    'إجراءات سريعة': 'Quick actions',
    'الأولى هي الرئيسية': 'First image is the main image',
    'الترتيب': 'Order',
    'الحالة': 'Status',
    'الاسم': 'Name',
    'الاسم ثلاثي': 'Full name',
    'التاريخ': 'Date',
    'الوقت': 'Time',
    'اليوم': 'Today',
    'أول طلب': 'First order',
    'آخر طلب': 'Last order',
    'الموبايل': 'Mobile',
    'الهاتف': 'Phone',
    'رقم آخر': 'Alternative number',
    'العنوان': 'Address',
    'الشارع، العمارة، الدور، المنطقة، المحافظة': 'Street, building, floor, area, city',
    'المدينة': 'City',
    'الدفع': 'Payment',
    'طريقة الدفع': 'Payment method',
    'الشحن': 'Shipping',
    'شحن مجاني': 'Free shipping',
    'المجموع الفرعي': 'Subtotal',
    'الخصم': 'Discount',
    'الإجمالي': 'Total',
    'السعر': 'Price',
    'السعر القديم': 'Old price',
    'القيمة': 'Value',
    'الكود': 'Code',
    'المعرف': 'ID',
    'الطلب': 'Order',
    'رقم الطلب': 'Order number',
    'العطر': 'Fragrance',
    'المنتج': 'Product',
    'العميل': 'Customer',
    'المباع': 'Sold',
    'المتبقي': 'Remaining',
    'باقي': 'Left',
    'نفد': 'Out of stock',
    'متاح': 'In stock',
    'جديد': 'New',
    'نشط': 'Active',
    'مؤكد': 'Confirmed',
    'تم الشحن': 'Shipped',
    'تم التسليم': 'Delivered',
    'مكتمل الاستخدام': 'Used up',
    'ملغي': 'Cancelled',
    'مسودة': 'Draft',
    'مؤرشف': 'Archived',
    'متوقف': 'Paused',
    'شغّال': 'Active',
    'مخفي تمامًا': 'Completely hidden',
    'مخفي عن العملاء': 'Hidden from customers',
    'منتهي': 'Expired',
    'بدون انتهاء': 'No expiry',
    'لا يوجد': 'None',
    'غير معروف': 'Unknown',
    'غير مصرح': 'Unauthorized',
    'موبايل': 'Mobile',
    'تابلت': 'Tablet',
    'كمبيوتر': 'Desktop',
    'زيارة صفحة': 'Page view',
    'مشاهدة عطر': 'Product view',
    'إضافة للسلة': 'Add to cart',
    'ضغط Upsell بالسلة': 'Cart upsell click',
    'بدء الدفع': 'Checkout started',
    'إتمام شراء': 'Purchase',
    'إتمام الشراء': 'Purchase',
    'مدة البقاء': 'Dwell time',
    'مدة الجلسة': 'Session duration',
    'الجلسات': 'Sessions',
    'الجلسات والمشاهدات': 'Sessions and views',
    'المشاهدات': 'Views',
    'مشاهدات الصفحات': 'Page views',
    'الزوار': 'Visitors',
    'زوار': 'Visitors',
    'الزيارات': 'Visits',
    'زيارات الموقع': 'Site visits',
    'الإيرادات (ج.م)': 'Revenue (EGP)',
    'إجمالي الإنفاق': 'Total spent',
    'متوسط الطلب': 'Average order',
    'عدد الطلبات': 'Number of orders',
    'نسبة الشراء': 'Conversion rate',
    'من الزيارة حتى الشراء': 'Visit to purchase',
    'توزيع الجمهور': 'Audience breakdown',
    'الجهاز والدولة': 'Device and country',
    'أكثر الصفحات زيارة': 'Top pages',
    'مصادر الزيارات': 'Traffic sources',
    'حملات الإعلانات (UTM)': 'Ad campaigns (UTM)',
    'الصفحة': 'Page',
    'الحدث': 'Event',
    'زجاجة مباعة': 'Bottles sold',
    'إجمالي': 'Total',
    'ج.م': 'EGP',
    'صنف': 'item',
    'طلب': 'orders',
    'عميل': 'customers',
    'زائر': 'visitors',
    'متوسط': 'Average',
    'مقارنة بآخر': 'Compared with previous',
    'آخر': 'Last',
    'إضافة عطر جديد': 'New product',
    'إضافة عطر آخر': 'Add another product',
    'إضافة طلب يدوي': 'Create manual order',
    'طلب يدوي': 'Manual order',
    'منتج جديد': 'New product',
    'كود خصم جديد': 'New discount',
    'تعديل بيانات العطر': 'Edit product',
    'تعديل كود الخصم': 'Edit discount',
    'إنشاء المنتج': 'Create product',
    'إنشاء الكود': 'Create discount',
    'إنشاء خصم': 'Create discount',
    'حذف المنتج': 'Delete product',
    'حذف الطلب': 'Delete order',
    'حذف كود الخصم': 'Delete discount code',
    'إعادة فتح الطلب': 'Reopen order',
    'إلغاء وإرجاع المخزون': 'Cancel and restock',
    'تعيين كرئيسية': 'Set as main',
    'حفظ الطلب': 'Save order',
    'تحديث كلمة المرور': 'Update password',
    'تغيير كلمة مرور الإدارة': 'Change admin password',
    'أدخل كلمة المرور الحالية.': 'Enter your current password.',
    'كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل.': 'New password must be at least 8 characters.',
    'تأكيد كلمة المرور غير مطابق.': 'New passwords do not match.',
    '8 أحرف على الأقل': 'At least 8 characters',
    'تصدير CSV': 'Export CSV',
    'تصدير Excel (CSV)': 'Export Excel (CSV)',
    'تحليل كامل': 'Full analytics',
    'التحليلات التفصيلية ←': 'Detailed analytics ←',
    '→ العودة للمنتجات': '→ Back to products',
    '→ لوحة التحكم': '→ Dashboard',
    'تحريك': 'Move',
    'تحريك لأعلى': 'Move up',
    'تحريك لأسفل': 'Move down',
    'نص شارة المقارنة': 'Comparison badge text',
    'ترتيب العرض': 'Sort order',
    'اسم العطر': 'Product name',
    'اسم المنتج مطلوب.': 'Product name is required.',
    'سطر الحجم والتركيز': 'Size and concentration line',
    'مستوحى من': 'Inspired by',
    'السعر يجب أن يكون أكبر من 0.': 'Price must be greater than 0.',
    'القيمة يجب أن تكون أكبر من 0.': 'Value must be greater than 0.',
    'النسبة لا يمكن أن تزيد عن 100%.': 'Percentage cannot exceed 100.',
    'نسبة (1–100) أو مبلغ بالجنيه.': 'Percentage (1–100) or amount in EGP.',
    'افصل النوتات بفاصلة (,)': 'Separate notes with a comma (,)',
    'افصل بين الفقرات بسطر فارغ.': 'Separate paragraphs with a blank line.',
    'افصل بين القيم بفاصلة (,)': 'Separate values with a comma (,)',
    'رابط صورة مباشر أو assets/file.webp': 'Direct image URL or assets/file.webp',
    'اختر صور من جهازك': 'Choose images from your device',
    'يُولّد تلقائيًا من الاسم': 'Auto-generated from the name',
    'يظهر فورًا كشريط علوي أنيق في الصفحة الرئيسية عند كتابة نص فيه.': 'Appears immediately as an elegant top bar on the homepage when filled in.',
    'اتركه فارغًا لإخفاء الشريط، أو اكتب مثلًا: Free Shipping on 2+ Bottles': 'Leave empty to hide the bar, or e.g. Free Shipping on 2+ Bottles',
    'شريط الإعلان العلوي بالموقع (اختياري)': 'Top announcement bar (optional)',
    'أضف UTM لروابط الإعلانات (مثل utm_source=meta) لمتابعة كل حملة هنا.': 'Add UTM to ad links (e.g. utm_source=meta) to track each campaign here.',
    'أي تعديل هنا يتطبق تلقائيًا على السلة، صفحة الدفع، وحساب السيرفر بدون أي تعديل في الكود.': 'Changes here apply automatically to the cart, checkout and server without code edits.',
    'الأرقام دي سرية تمامًا ومبتظهرش للعملاء — العميل بيشوف بس هل العطر متوفر ولا Out of Stock. زود «حد المخزون» لما تنزل دفعة جديدة.': 'These numbers are strictly internal and never shown to customers — they only see in stock or Out of Stock. Raise the stock limit when a new batch arrives.',
    'الشحن المجاني يُطبق أوتوماتيك عند قطعتين فأكتر (والمخزون يُخصم تلقائيًا).': 'Free shipping applies automatically on 2+ items (and stock is deducted automatically).',
    '0 = بدون حد أقصى.': '0 = unlimited.',
    'تأكيد عبر واتساب': 'WhatsApp confirmation',
    'ملاحظات الشحن أو المتابعة مع العميل…': 'Shipping notes or customer follow-up…',
    'أوردر من رسائل إنستجرام / واتساب…': 'Order from Instagram / WhatsApp messages…',
    'ابحث برقم الطلب أو الاسم أو الموبايل…': 'Search order number, name or phone…',
    'ابحث باسم العطر أو المستوحى منه…': 'Search products…',
    'ابحث بالاسم أو رقم الموبايل…': 'Search name or phone…',
    'إلغاء الطلب وإرجاع القطع إلى المخزون؟': 'Cancel this order and return its items to stock?',
    'حذف هذا الطلب نهائيًا؟ سيتم إرجاع المخزون إذا لم يكن ملغيًا.': 'Delete this order permanently? Stock will be returned if it was not cancelled.',
    'يرجى إدخال اسم العميل ورقم الموبايل والعنوان.': 'Please enter the customer name, mobile number and address.',
    'يرجى إدخال كود الخصم.': 'Discount code is required.',
    'انتهت جلستك. يرجى تسجيل الدخول مرة أخرى.': 'Your session expired. Please sign in again.',
    'تعذر الاتصال بالسيرفر. تحقق من الاتصال وحاول مرة أخرى.': 'Could not reach the server. Check your connection.',
    'تعذر النسخ.': 'Could not copy.',
    'تعذر قراءة الصورة.': 'Could not read that image.',
    'فشل رفع الصورة': 'Upload failed',
    'تم تسجيل الطلب وخصم المخزون بنجاح.': 'Order created and stock deducted.',
    'تم إلغاء الطلب وإرجاع المخزون.': 'Order cancelled — stock returned.',
    'تم تحديث الطلب بنجاح.': 'Order updated.',
    'تم حذف الطلب.': 'Order deleted.',
    'تم تحديث المخزون بنجاح.': 'Stock updated.',
    'تم إنشاء المنتج بنجاح.': 'Product created.',
    'تم حفظ تعديلات المنتج.': 'Product saved.',
    'تم حذف المنتج.': 'Product deleted.',
    'تمت أرشفة المنتج.': 'Product archived.',
    'تمت استعادة المنتج.': 'Product restored.',
    'المنتج غير موجود.': 'Product not found.',
    'تم إنشاء كود الخصم.': 'Discount created.',
    'تم تفعيل الكود.': 'Discount activated.',
    'تم إيقاف الكود.': 'Discount paused.',
    'تم حذف كود الخصم.': 'Discount deleted.',
    'تم تغيير كلمة المرور بنجاح.': 'Password changed.',
    'كلمة المرور غير صحيحة.': 'Sign in failed.',
    'تم حفظ الإعدادات وتطبيقها على المتجر.': 'Settings saved and applied to the store.',
    'تم نسخ الرقم.': 'Phone number copied.',
    'تم تصدير المنتجات.': 'Products exported.',
    'تم تصدير قائمة العملاء.': 'Customers exported.',
    'تم تصدير ملف الطلبات بنجاح.': 'Orders exported.',
    'لا توجد أكواد خصم بعد. أنشئ أول كود خصم الآن.': 'No discounts yet. Create your first discount now.',
    'لا توجد بيانات دفع بعد.': 'No payment data yet.',
    'لا توجد بيانات دول بعد.': 'No country data yet.',
    'لا توجد بيانات عطور بعد في هذه الفترة.': 'No product data for this period.',
    'لا توجد بيانات في هذه الفترة بعد.': 'No data for this period yet.',
    'لا توجد زيارات صفحات بعد.': 'No page views yet.',
    'لا توجد صور بعد.': 'No images yet.',
    'لا توجد طلبات بعد.': 'No orders yet.',
    'لا توجد طلبات حتى الآن.': 'No orders yet.',
    'لا توجد طلبات مطابقة لهذا الفلتر.': 'No orders match this filter.',
    'لا توجد مبيعات في هذه الفترة بعد.': 'No sales in this period yet.',
    'لا توجد مصادر مسجلة بعد.': 'No sources recorded yet.',
    'لا توجد منتجات مسجلة.': 'No products recorded.',
    'لا توجد منتجات مطابقة.': 'No matching products.',
    'لا يوجد عملاء بعد.': 'No customers yet.',
    'لا يوجد نشاط مسجل حتى الآن.': 'No activity recorded yet.',
    'المخزون مستقر تمامًا حاليًا.': 'Stock is perfectly stable right now.',
    'حدث خطأ غير متوقع.': 'Something went wrong.',
    'فشل الطلب (': 'Request failed (',
    'جاري تحميل لوحة التحكم…': 'Loading dashboard…',
    'جاري تحميل الطلبات…': 'Loading orders…',
    'جاري تحميل المنتجات…': 'Loading products…',
    'جاري تحميل بيانات المنتج…': 'Loading product…',
    'جاري تحميل المخزون…': 'Loading inventory…',
    'جاري تحميل أكواد الخصم…': 'Loading discounts…',
    'جاري تحميل بيانات العملاء…': 'Loading customers…',
    'جاري تحليل بيانات الموقع…': 'Loading analytics…',
    'جاري تحميل الإعدادات…': 'Loading settings…',
    'جاري تحميل تفاصيل الطلب…': 'Loading order…',
    'جاري الدخول…': 'Signing in…',
    'جاري الحفظ…': 'Saving…',
    'جاري التغيير…': 'Changing…',
    'جاري ضغط ورفع': 'Compressing & uploading',
    'جاري التحميل…': 'Loading…',
    'جاري…': 'Working…',
    '24 ساعة': '24 hours',
    '7 أيام': '7 days',
    '30 يوم': '30 days',
    '90 يوم': '90 days',
    'سنة': '12 months',
    '0 ث': '0 sec',
    'ث': 's',
    'د': 'm',
    '5 محاولات / 15 دقيقة': '5 attempts / 15 minutes',
    'الحماية من المحاولات': 'Brute-force protection',
    'التتبع النشط': 'Active tracking',
    'ظهور المخزون للعملاء': 'Customer stock visibility',
    '+ طلب يدوي': '+ Manual order',
    '+ منتج جديد': '+ New product',
  };
  var ADMIN_PREFIX_RULES = [
    ['فشل الطلب (', 'Request failed (']
  ];
  var REV = {};
  Object.keys(DICT).forEach(function (en) {
    var ar = DICT[en];
    if (ar && !REV[ar]) REV[ar] = en;
  });
  Object.keys(ADMIN_REV).forEach(function (ar) { REV[ar] = ADMIN_REV[ar]; });

  var origText = new WeakMap();
  var origAttr = new WeakMap();
  var lang = 'en';
  var applying = false;

  function getStored() {
    try {
      var v = localStorage.getItem(LANG_KEY);
      if (IS_ADMIN) return v === 'en' ? 'en' : 'ar';
      return v === 'ar' ? 'ar' : 'en';
    } catch (e) { return IS_ADMIN ? 'ar' : 'en'; }
  }
  function setStored(v) {
    try { localStorage.setItem(LANG_KEY, v); } catch (e) {}
  }

  var SRC_RE = IS_ADMIN ? /[\u0600-\u06FF]/ : /[A-Za-z]/;

  function lookup(source, attr) {
    var normalized = source.replace(/\s+/g, ' ').trim();
    var trimmed = source.trim();
    if (IS_ADMIN) {
      if (lang !== 'en') return source;
      if (REV[normalized]) return REV[normalized];
      if (REV[trimmed]) return source.replace(trimmed, REV[trimmed]);
      for (var a = 0; a < ADMIN_PREFIX_RULES.length; a++) {
        if (normalized.indexOf(ADMIN_PREFIX_RULES[a][0]) === 0) {
          return source.replace(ADMIN_PREFIX_RULES[a][0], ADMIN_PREFIX_RULES[a][1]);
        }
      }
      return source;
    }
    if (lang !== 'ar') return source;
    var map = attr ? null : DICT;
    if (map && Object.prototype.hasOwnProperty.call(map, normalized)) return map[normalized];
    if (Object.prototype.hasOwnProperty.call(DICT, trimmed)) return source.replace(trimmed, DICT[trimmed]);
    if (attr) return source;
    var base = source;
    for (var s = 0; s < SUFFIX_RULES.length; s++) {
      if (normalized.slice(-SUFFIX_RULES[s][0].length) === SUFFIX_RULES[s][0]) {
        base = base.slice(0, -SUFFIX_RULES[s][0].length) + SUFFIX_RULES[s][1];
      }
    }
    for (var p = 0; p < PREFIX_RULES.length; p++) {
      if (normalized.indexOf(PREFIX_RULES[p][0]) === 0) {
        base = base.replace(PREFIX_RULES[p][0], PREFIX_RULES[p][1]);
        break;
      }
    }
    for (var k = 0; k < SUBSTRING_RULES.length; k++) {
      base = base.split(SUBSTRING_RULES[k][0]).join(SUBSTRING_RULES[k][1]);
    }
    return base;
  }

  function translateTextNode(node) {
    var cur = node.nodeValue;
    if (cur === null || cur === undefined) return;
    var rec = origText.get(node);
    if (!rec && !SRC_RE.test(cur)) return;
    if (!rec || cur !== rec.applied) {
      rec = { source: cur, applied: cur };
      origText.set(node, rec);
    }
    var next = lookup(rec.source, false);
    if (next !== cur) {
      rec.applied = next;
      node.nodeValue = next;
    }
  }

  function translateAttr(el, attr) {
    var cur = el.getAttribute(attr);
    if (!cur) return;
    var map = origAttr.get(el);
    if (!map && !SRC_RE.test(cur)) return;
    if (!map) { map = {}; origAttr.set(el, map); }
    var rec = map[attr];
    if (!rec || cur !== rec.applied) {
      rec = { source: cur, applied: cur };
      map[attr] = rec;
    }
    var next = lookup(rec.source, true);
    if (next !== cur) {
      rec.applied = next;
      el.setAttribute(attr, next);
    }
  }

  function skipNode(node) {
    var el = node.nodeType === 1 ? node : node.parentElement;
    if (!el) return true;
    if (el.closest('script,style,noscript,svg,code,pre,[data-no-i18n],[aria-hidden="true"]:not(#sticky-atc)')) return true;
    return false;
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      if (!skipNode(root)) translateTextNode(root);
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) {
      if (skipNode(root)) return;
      if (root.hasAttribute('placeholder')) translateAttr(root, 'placeholder');
      if (root.hasAttribute('aria-label')) translateAttr(root, 'aria-label');
      if (root.hasAttribute('title')) translateAttr(root, 'title');
    }
    var child = root.firstChild;
    while (child) {
      walk(child);
      child = child.nextSibling;
    }
  }

  function translateAll() {
    applying = true;
    try {
      walk(document.documentElement);
      var title = document.title.trim();
      if (IS_ADMIN) {
        document.title = lang === 'en' ? (REV[origTitle] || origTitle) : origTitle;
      } else if (lang === 'ar') {
        if (DICT[title]) {
          origTitle = title;
          document.title = DICT[title];
        }
      } else {
        document.title = origTitle;
      }
      updateButtons();
    } finally {
      applying = false;
    }
  }
  var origTitle = document.title.trim();

  function buttonMarkup() {
    if (lang === 'ar') {
      return '<span class="lang-long">EN</span><span class="lang-short">EN</span>';
    }
    return '<span class="lang-long"><span class="lang-ar-glyph">ع</span> العربية</span>' +
           '<span class="lang-short"><span class="lang-ar-glyph">ع</span></span>';
  }

  function updateButtons() {
    var btns = document.querySelectorAll('[data-lang-toggle]');
    var markup = buttonMarkup();
    var aria = lang === 'ar' ? 'التبديل إلى الإنجليزية' : 'التبديل إلى العربية';
    var title = lang === 'ar' ? 'English' : 'العربية';
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.innerHTML !== markup) b.innerHTML = markup;
      if (b.getAttribute('aria-label') !== aria) b.setAttribute('aria-label', aria);
      if (b.getAttribute('title') !== title) b.setAttribute('title', title);
      if (!b.hasAttribute('data-no-i18n')) b.setAttribute('data-no-i18n', '');
    }
  }

  function ensureButton() {
    // Storefront nav: place as first item in .nav-actions (before the cart)
    var navActions = document.querySelector('.nav-actions');
    if (navActions && !navActions.querySelector('[data-lang-toggle]')) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lang-btn';
      btn.setAttribute('data-lang-toggle', '');
      navActions.insertBefore(btn, navActions.firstChild);
    }
    // Admin login card
    var loginCard = document.querySelector('.login-card');
    if (loginCard && !loginCard.querySelector('[data-lang-toggle]')) {
      var lbtn = document.createElement('button');
      lbtn.type = 'button';
      lbtn.className = 'lang-btn';
      lbtn.setAttribute('data-lang-toggle', '');
      loginCard.insertBefore(lbtn, loginCard.firstChild);
    }
    // Admin topbar (when logged in)
    var topActions = document.getElementById('top-actions');
    if (topActions && !topActions.querySelector('[data-lang-toggle]')) {
      var tbtn = document.createElement('button');
      tbtn.type = 'button';
      tbtn.className = 'lang-btn';
      tbtn.setAttribute('data-lang-toggle', '');
      topActions.insertBefore(tbtn, topActions.firstChild);
    }
  }

  function apply(nextLang) {
    lang = nextLang === 'ar' ? 'ar' : 'en';
    setStored(lang);
    document.documentElement.lang = lang;
    // Admin layout is natively RTL in both languages; only the store flips dir.
    document.documentElement.dir = (IS_ADMIN || lang === 'ar') ? 'rtl' : 'ltr';
    ensureButton();
    translateAll();
  }

  function toggle() { apply(lang === 'ar' ? 'en' : 'ar'); }

  function translated(str) {
    var s = String(str == null ? '' : str).trim();
    if (IS_ADMIN) return lang === 'en' ? (REV[s] || String(str)) : String(str);
    if (lang !== 'ar') return String(str);
    return DICT[s] || String(str);
  }

  // Alert / confirm dialogs follow the selected language too
  var nativeAlert = window.alert;
  var nativeConfirm = window.confirm;
  window.alert = function (msg) { return nativeAlert.call(window, translated(msg)); };
  window.confirm = function (msg) { return nativeConfirm.call(window, translated(msg)); };

  var observer = new MutationObserver(function (records) {
    if (applying) return;
    applying = true;
    try {
      var touched = false;
      for (var i = 0; i < records.length; i++) {
        var r = records[i];
        if (r.type === 'childList') {
          for (var j = 0; j < r.addedNodes.length; j++) walk(r.addedNodes[j]);
          touched = true;
        } else if (r.type === 'characterData') {
          if (!skipNode(r.target)) translateTextNode(r.target);
        } else if (r.type === 'attributes') {
          var el = r.target;
          if (el && r.attributeName === 'aria-hidden' && el.id === 'sticky-atc' && el.getAttribute('aria-hidden') !== 'true') {
            walk(el);
          }
          if (el && !skipNode(el) && !el.hasAttribute('data-lang-toggle')) {
            translateAttr(el, r.attributeName);
          }
        }
      }
      var before = document.querySelectorAll('[data-lang-toggle]').length;
      ensureButton();
      if (document.querySelectorAll('[data-lang-toggle]').length !== before) updateButtons();
    } finally {
      applying = false;
    }
  });

  window.GlimpseI18N = { apply: apply, toggle: toggle, getLang: function () { return lang; }, dict: DICT };

  function init() {
    apply(getStored());
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'aria-label', 'title', 'aria-hidden']
    });
  }

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest && e.target.closest('[data-lang-toggle]');
    if (btn) {
      e.preventDefault();
      toggle();
    }
  });

  window.addEventListener('storage', function (e) {
    if (e.key === LANG_KEY) apply(getStored());
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
