<script lang="ts">
  import { onMount } from 'svelte';
  import { isNavigationActive, type NavigationGroups } from '../config/navigation';

  export let groups: NavigationGroups;
  export let pathname: string;

  let dialog: HTMLDialogElement;
  let open = false;

  const groupLabels = {
    primary: '主要导航',
    explore: '探索',
    connect: '连接',
  } as const;

  function openMenu() {
    dialog.showModal();
    open = true;
    dialog.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true });
  }

  function openAppearance() {
    dialog.close();
    document.dispatchEvent(new Event('breeze:appearance'));
  }

  onMount(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeIfWide = () => { if (desktop.matches && dialog.open) dialog.close(); };
    desktop.addEventListener('change', closeIfWide);
    return () => desktop.removeEventListener('change', closeIfWide);
  });
</script>

<button
  type="button"
  aria-label="打开主菜单"
  aria-expanded={open}
  aria-controls="mobile-main-menu"
  aria-haspopup="dialog"
  on:click={openMenu}
  class="breeze-tool"
>
  <svg class="icon" aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"><use href="#svg-Menu" /></svg>
</button>
<dialog
  bind:this={dialog}
  id="mobile-main-menu"
  class="breeze-drawer"
  aria-label="主菜单"
  on:close={() => open = false}
  on:pointerdown={(event) => { if (event.target === dialog) dialog.close(); }}
>
  <div class="breeze-drawer-body">
    <div class="breeze-drawer-head">
      <button type="button" on:click={openAppearance}>外观设置</button>
      <button type="button" aria-label="关闭主菜单" on:click={() => dialog.close()} class="breeze-tool">
        <svg class="icon" aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"><use href="#svg-X" /></svg>
      </button>
    </div>

    {#each Object.entries(groups) as [groupName, items]}
      <nav aria-label={groupLabels[groupName as keyof typeof groupLabels]}>
        <p>{groupLabels[groupName as keyof typeof groupLabels]}</p>
        <div>
          {#each items as item}
            <a
              href={item.href}
              aria-current={isNavigationActive(pathname, item) ? 'page' : undefined}
              on:click={() => dialog.close()}
            >{item.label}</a>
          {/each}
        </div>
      </nav>
    {/each}
  </div>
</dialog>
