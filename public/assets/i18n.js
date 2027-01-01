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

  var LANG_KEY = 'glimpse_lang';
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

  /* Long-form paragraph translations (whitespace-normalized keys) */
  DICT['Glimpse was founded in 2025 to bring Egyptian customers an international, luxurious fragrance experience — premium, high-concentration Eau de Parfums made with the highest-quality oils sourced in the Middle East, blended by professional perfumers using English alcohol at precisely the right percentages. The result is the best experience we can offer, at prices that make sense.'] = 'تأسست Glimpse عام 2025 لتقدّم للعملاء في مصر تجربة عطرية عالمية فاخرة — أو دو بارفان عالي التركيز مصنوع من أجود الزيوت المستخلصة من الشرق الأوسط، وممزوجة بواسطة خبراء عطورين باستخدام كحول إنجليزي بنسب مدروسة بدقة. النتيجة هي أفضل تجربة نستطيع تقديمها بأسعار منطقية.';
  DICT['Our customers are special as our products, so anyone can refund the order after 3 days of receiving the order and get the perfume’s value back, or exchange it within 14 days and pay for the shipping only.'] = 'عملاؤنا مميزون مثل منتجاتنا، لذا يمكن لأي شخص استرجاع الطلب بعد 3 أيام من استلامه والحصول على قيمة العطر، أو استبداله خلال 14 يومًا مع دفع رسوم الشحن فقط.';
  DICT["It's a rich, dark oud fragrance with a surprisingly juicy fruity opening. You get that exotic fruity sweetness first, then the oud starts becoming more prominent, giving it a deep, woody and luxurious character. As it dries down, amber and vanilla make it warmer, smoother and slightly sweet. It's powerful and elegant without smelling like a basic traditional oud."] = 'عطر عود غني وداكن بافتتاحية فاكهية عصيرية مفاجئة. تشعر أولًا بحلاوة الفاكهة الغريبة، ثم يبدأ العود بالظهور بقوة ليمنحه طابعًا عميقًا وخشبيًا فاخرًا. ومع جفافه، يضيف العنبر والفانيلا دفئًا ونعومة وحلاوة خفيفة. إنه قوي وأنيق من غير رائحة العود التقليدية المعتادة.';
  DICT['Projects for 5–9 hours — a noticeable oud-and-fruit trail that stays present well into the wear, then settles into a warm amber-vanilla skin scent.'] = 'يفوح لمدة 5–9 ساعات — أثر واضح من العود والفاكهة يبقى حاضرًا طوال الارتداء، ثم يستقر على رائحة عنبر وفانيلا دافئة على البشرة.';

  var PREFIX_RULES = [
    ['Inspired by ', 'مستوحى من '],
    ['Lasts and projects better than the original fragrance (', 'يثبت ويفوح أفضل من العطر الأصلي ('],
    ['Based on aggregated reviews of the original fragrance (', 'بناءً على مراجعات العطر الأصلي ('],
    ['Projects for ', 'يفوح لمدة ']
  ];
  var SUFFIX_RULES = [
    [' and our own wear testing.', ' واختباراتنا الخاصة.']
  ];

  var origText = new WeakMap();
  var origAttr = new WeakMap();
  var lang = 'en';
  var applying = false;

  function getStored() {
    try { return localStorage.getItem(LANG_KEY) === 'ar' ? 'ar' : 'en'; } catch (e) { return 'en'; }
  }
  function setStored(v) {
    try { localStorage.setItem(LANG_KEY, v); } catch (e) {}
  }

  function translateTextNode(node) {
    var cur = node.nodeValue;
    if (!cur) return;
    var rec = origText.get(node);
    if (!rec && !/[A-Za-z]/.test(cur)) return;
    if (!rec || cur !== rec.applied) {
      rec = { source: cur, applied: cur };
      origText.set(node, rec);
    }
    var next = rec.source;
    if (lang === 'ar') {
      var normalized = rec.source.replace(/\s+/g, ' ').trim();
      var trimmed = rec.source.trim();
      if (DICT[normalized]) next = DICT[normalized];
      else if (DICT[trimmed]) next = rec.source.replace(trimmed, DICT[trimmed]);
      else {
        var base = rec.source;
        for (var s = 0; s < SUFFIX_RULES.length; s++) {
          if (normalized.slice(-SUFFIX_RULES[s][0].length) === SUFFIX_RULES[s][0]) {
            base = base.slice(0, -SUFFIX_RULES[s][0].length) + SUFFIX_RULES[s][1];
          }
        }
        for (var p = 0; p < PREFIX_RULES.length; p++) {
          if (normalized.indexOf(PREFIX_RULES[p][0]) === 0) {
            next = base.replace(PREFIX_RULES[p][0], PREFIX_RULES[p][1]);
            break;
          }
        }
      }
    }
    if (next !== cur) {
      rec.applied = next;
      node.nodeValue = next;
    }
  }

  function translateAttr(el, attr) {
    var cur = el.getAttribute(attr);
    if (!cur) return;
    var map = origAttr.get(el);
    if (!map && !/[A-Za-z]/.test(cur)) return;
    if (!map) { map = {}; origAttr.set(el, map); }
    var rec = map[attr];
    if (!rec || cur !== rec.applied) {
      rec = { source: cur, applied: cur };
      map[attr] = rec;
    }
    var next = rec.source;
    if (lang === 'ar') {
      var normalized = rec.source.replace(/\s+/g, ' ').trim();
      if (DICT[normalized]) next = DICT[normalized];
      else if (DICT[rec.source.trim()]) next = rec.source.replace(rec.source.trim(), DICT[rec.source.trim()]);
    }
    if (next !== cur) {
      rec.applied = next;
      el.setAttribute(attr, next);
    }
  }

  function skipNode(node) {
    var el = node.nodeType === 1 ? node : node.parentElement;
    if (!el) return true;
    if (el.closest('script,style,noscript,svg,code,pre,[data-no-i18n],[aria-hidden="true"]')) return true;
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
      if (lang === 'ar') {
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
    var aria = lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية';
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
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    ensureButton();
    translateAll();
  }

  function toggle() { apply(lang === 'ar' ? 'en' : 'ar'); }

  function translated(str) {
    if (lang !== 'ar') return str;
    var s = String(str == null ? '' : str).trim();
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
      attributeFilter: ['placeholder', 'aria-label', 'title']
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
