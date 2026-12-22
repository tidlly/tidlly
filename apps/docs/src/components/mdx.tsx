import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import { Step, Steps } from 'fumadocs-ui/components/steps';
import { Icon } from '@/components/icons';
import { Logo } from '@/components/logo';
import { ClientLogos, NetworkLogos } from '@/components/home';
import { Hero } from '@/components/hero';
import { NetworkFacts } from '@/components/network-facts';
import type { MDXComponents } from 'mdx/types';

export function getMDXComponents(components?: MDXComponents) {
  return { ...defaultMdxComponents, Tab, Tabs, Step, Steps, Icon, Logo, Hero, NetworkLogos, ClientLogos, NetworkFacts, ...components } satisfies MDXComponents;
}
