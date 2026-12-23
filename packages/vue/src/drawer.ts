import { defineComponent } from 'vue';
import { drawerLook, modalEmits } from './dialog-frame.js';
import { dialogProps, iconProp, useDialogPanel } from './dialog.js';
import { drawerOwner, useTextOwner } from './shared.js';

export const Drawer = defineComponent({
  name: 'HwDrawer', inheritAttrs: false,
  props: { ...dialogProps, ...drawerLook, icon: iconProp }, emits: modalEmits,
  setup: (props, context) => useDialogPanel(useTextOwner(drawerOwner, 'Drawer'), props, context),
});
