/**
 * Translate our local template row shape into the `components` array
 * shape that Meta's POST /{waba_id}/message_templates endpoint expects.
 *
 * Keep this function pure and JSON-shaped — the submit route and the
 * (future) edit route both call it, and unit tests assert the exact
 * payload by snapshot.
 *
 * Spec reference:
 *   https://developers.facebook.com/docs/whatsapp/business-management-api/message-templates/components
 */

import { extractTemplateVariables, isNamedVariable } from './template-validators';
import type { TemplatePayload } from './template-validators';
import type { TemplateButton } from '@/types';

export interface MetaNamedParamExample {
  param_name: string;
  example: string;
}

export interface MetaComponent {
  type: 'HEADER' | 'BODY' | 'FOOTER' | 'BUTTONS';
  format?: 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT';
  text?: string;
  buttons?: MetaButtonPayload[];
  example?: {
    header_text?: string[];
    header_text_named_params?: MetaNamedParamExample[];
    header_url?: string[];
    header_handle?: string[];
    body_text?: string[][];
    body_text_named_params?: MetaNamedParamExample[];
  };
}

interface MetaButtonPayload {
  type: 'QUICK_REPLY' | 'URL' | 'PHONE_NUMBER' | 'COPY_CODE';
  text: string;
  url?: string;
  phone_number?: string;
  example?: string[];
}

function buildHeaderComponent(payload: TemplatePayload): MetaComponent | null {
  const { header_type, header_content, header_media_url, header_handle } = payload;
  if (!header_type) return null;

  if (header_type === 'text') {
    const headerSample = payload.sample_values?.header;
    const headerVars = extractTemplateVariables(header_content ?? '');
    const component: MetaComponent = {
      type: 'HEADER',
      format: 'TEXT',
      text: header_content,
    };
    if (headerSample && headerSample.length > 0) {
      if (headerVars.length > 0 && headerVars.every(isNamedVariable)) {
        // Named parameters are paired with examples by param_name, in
        // the same sorted order the UI collects sample values.
        component.example = {
          header_text_named_params: headerVars.map((paramName, i) => ({
            param_name: paramName,
            example: headerSample[i] ?? '',
          })),
        };
      } else {
        component.example = { header_text: headerSample };
      }
    }
    return component;
  }

  const format =
    header_type === 'image'
      ? 'IMAGE'
      : header_type === 'video'
        ? 'VIDEO'
        : 'DOCUMENT';
  const component: MetaComponent = { type: 'HEADER', format };
  if (header_handle) {
    component.example = { header_handle: [header_handle] };
  } else if (header_media_url) {
    component.example = { header_url: [header_media_url] };
  }
  return component;
}

function buildBodyComponent(payload: TemplatePayload): MetaComponent {
  const component: MetaComponent = {
    type: 'BODY',
    text: payload.body_text,
  };
  const bodySample = payload.sample_values?.body;
  if (bodySample && bodySample.length > 0) {
    const bodyVars = extractTemplateVariables(payload.body_text);
    if (bodyVars.length > 0 && bodyVars.every(isNamedVariable)) {
      // Named parameter templates use body_text_named_params, with each
      // example bound to its param_name (sorted order, matching samples).
      component.example = {
        body_text_named_params: bodyVars.map((paramName, i) => ({
          param_name: paramName,
          example: bodySample[i] ?? '',
        })),
      };
    } else {
      // Meta expects body_text as a 2D array — outer is "examples",
      // inner is the values for each variable. We submit a single
      // example row.
      component.example = { body_text: [bodySample] };
    }
  }
  return component;
}

function buildFooterComponent(payload: TemplatePayload): MetaComponent | null {
  if (!payload.footer_text?.trim()) return null;
  return { type: 'FOOTER', text: payload.footer_text };
}

function buildButtonPayload(b: TemplateButton): MetaButtonPayload {
  switch (b.type) {
    case 'QUICK_REPLY':
      return { type: 'QUICK_REPLY', text: b.text };
    case 'URL': {
      const payload: MetaButtonPayload = {
        type: 'URL',
        text: b.text,
        url: b.url,
      };
      if (b.example) payload.example = [b.example];
      return payload;
    }
    case 'PHONE_NUMBER':
      return { type: 'PHONE_NUMBER', text: b.text, phone_number: b.phone_number };
    case 'COPY_CODE':
      return { type: 'COPY_CODE', text: b.text, example: [b.example] };
  }
}

function buildButtonsComponent(payload: TemplatePayload): MetaComponent | null {
  if (!payload.buttons || payload.buttons.length === 0) return null;
  return {
    type: 'BUTTONS',
    buttons: payload.buttons.map(buildButtonPayload),
  };
}

export interface MetaTemplateSubmitPayload {
  name: string;
  category: 'MARKETING' | 'UTILITY' | 'AUTHENTICATION';
  language: string;
  /** Only sent for named-variable templates; Meta defaults to positional. */
  parameter_format?: 'named';
  components: MetaComponent[];
}

const CATEGORY_TO_META: Record<
  'Marketing' | 'Utility' | 'Authentication',
  MetaTemplateSubmitPayload['category']
> = {
  Marketing: 'MARKETING',
  Utility: 'UTILITY',
  Authentication: 'AUTHENTICATION',
};

/**
 * Assemble the full submit payload (name + category + language +
 * components in canonical order: HEADER → BODY → FOOTER → BUTTONS).
 */
export function buildMetaTemplatePayload(
  payload: TemplatePayload,
): MetaTemplateSubmitPayload {
  const components: MetaComponent[] = [];
  const header = buildHeaderComponent(payload);
  if (header) components.push(header);
  components.push(buildBodyComponent(payload));
  const footer = buildFooterComponent(payload);
  if (footer) components.push(footer);
  const buttons = buildButtonsComponent(payload);
  if (buttons) components.push(buttons);

  const hasNamedVariables = [
    ...extractTemplateVariables(payload.body_text),
    ...(payload.header_type === 'text'
      ? extractTemplateVariables(payload.header_content ?? '')
      : []),
    ...(payload.buttons ?? [])
      .filter((b) => b.type === 'URL')
      .flatMap((b) => extractTemplateVariables(b.url ?? '')),
  ].some(isNamedVariable);

  const result: MetaTemplateSubmitPayload = {
    name: payload.name,
    category: CATEGORY_TO_META[payload.category],
    language: payload.language,
    components,
  };
  if (hasNamedVariables) result.parameter_format = 'named';
  return result;
}
