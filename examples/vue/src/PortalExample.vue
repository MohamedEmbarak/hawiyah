<script setup lang="ts">
import { computed, ref } from 'vue';
import { Accordion, Button, MobileTopBar, NavigationDrawer, PortalLayout, SecondaryNav, ServiceCard } from '@hawiyah/vue';
import logo from '../../../brand/assets/hawiyah-wordmark.svg';
const english = ref(false); const t = (ar: string, en: string) => english.value ? en : ar;
const links = computed(() => [{ label: t('الخدمات', 'Services'), href: '#services', current: true }, { label: t('تواصل معنا', 'Contact us'), href: '#contact' }]);
</script>
<template>
  <PortalLayout :lang="english ? 'en' : 'ar'" :dir="english ? 'ltr' : 'rtl'" :header-props="{ links }" :secondary-navigation="[links[0]!]" main-id="portal-content"
    :skip-label="t('انتقل إلى المحتوى', 'Skip to content')" :menu-label="t('القائمة', 'Menu')" :navigation-label="t('التنقل الرئيسي', 'Main navigation')" :secondary-label="t('التنقل الثانوي', 'Secondary navigation')" :breadcrumb-label="t('مسار التنقل', 'Breadcrumb')" :footer-label="t('روابط التذييل', 'Footer links')"
    :breadcrumbs="[{ label: t('الرئيسية', 'Home'), href: '/' }, { label: t('الخدمات', 'Services'), current: true }]" :footer-props="{ externalLabel: t('يفتح في نافذة جديدة', 'opens in a new window'), links: [{ label: t('الخصوصية', 'Privacy'), href: '#privacy' }] }">
    <template #brand><img :src="logo" alt="هوية" width="96" height="40" /></template>
    <template #actions><Button variant="ghost" @click="english = !english">{{ english ? 'العربية' : 'English' }}</Button></template>
    <section id="services" class="hw-stack"><h1>{{ t('الخدمات', 'Services') }}</h1><h2>{{ t('الخدمات المتاحة', 'Available services') }}</h2><ServiceCard :title="t('دليل الخدمات', 'Service directory')" :description="t('اكتشف خدمات الجهة ومتطلبات التقديم.', 'Explore services and application requirements.')" href="#contact" :action-label="t('عرض الخدمة', 'View service')" /></section>
    <section id="contact"><h2>{{ t('تواصل معنا', 'Contact us') }}</h2><p>{{ t('مثال توضيحي بدون إرسال بيانات.', 'Demonstration only; no data is submitted.') }}</p></section>
    <section data-testid="mobile-top-bar-showcase"><MobileTopBar :heading-level="2" :title="t('طلباتي','My requests')" :subtitle="t('تابع طلباتك','Track your applications')" back-href="#services" :back-label="t('رجوع','Back')"><template #actions><a class="hw-button hw-icon-button" data-variant="ghost" href="#contact" :aria-label="t('بحث','Search')"><span class="hw-icon" data-icon="search-01" aria-hidden="true" /></a></template></MobileTopBar></section>
    <section data-testid="navigation-drawer-showcase"><NavigationDrawer :title="t('التنقل','Navigation')" :navigation-label="t('التنقل الرئيسي','Main navigation')" :close-label="t('إغلاق القائمة','Close navigation')" :items="[
      {id:'home',label:t('الرئيسية','Home'),href:'#portal-content',current:true,icon:'home-01'},
      {id:'services',label:t('الخدمات','Services'),children:[{id:'directory',label:t('دليل الخدمات','Service directory'),href:'#services'},{id:'contact',label:t('تواصل معنا','Contact us'),href:'#contact'}]},
      {id:'disabled',label:t('قريبًا','Coming soon'),href:'#disabled',disabled:true}]">
      <template #trigger="{attrs}"><Button data-testid="navigation-drawer-trigger" v-bind="attrs">{{ t('فتح التنقل','Open navigation') }}</Button></template><template #user><p>{{ t('مرحبًا بك في هوية','Welcome to Hawiyah') }}</p></template>
    </NavigationDrawer></section>
    <SecondaryNav variant="mobile" :label="t('تنقل الجوال', 'Mobile navigation')" :items="[
      {label:t('الرئيسية','Home'),href:'#portal-content',current:true,icon:'home-01'},
      {label:t('الخدمات','Services'),href:'#services',icon:'search-01'},
      {label:t('المزيد','More'),href:'#contact',icon:'menu-01'}]" />
    <section data-testid="accordion-showcase"><h2>{{ t('أسئلة شائعة','Frequently asked questions') }}</h2><Accordion exclusive :items="[
      {value:'one',title:t('كيف أبدأ؟','How do I start?'),content:t('اختر الخدمة وراجع المتطلبات ثم ابدأ الطلب.','Choose a service, review the requirements, then start your application.')},
      {value:'two',title:t('هل يمكنني حفظ الطلب؟','Can I save my application?'),content:t('نعم، يدير التطبيق حفظ مسودة الطلب.','Yes, draft saving is managed by your application.')}]" /></section>
    <template #footer><p>{{ t('نموذج محلي لهيكل البوابة', 'Local portal shell example') }}</p></template>
  </PortalLayout>
</template>
