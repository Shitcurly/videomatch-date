<?php

namespace App\Support;

/**
 * Allowlist HTML sanitizer for rich chat messages.
 * Assumption: no HTMLPurifier dependency — use DOMDocument + tag allowlist.
 */
final class ChatHtmlSanitizer
{
    private const ALLOWED_TAGS = [
        'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'strike',
        'code', 'pre', 'ul', 'ol', 'li', 'blockquote', 'a',
    ];

    public static function sanitize(string $html): string
    {
        $html = trim($html);
        if ($html === '') {
            return '';
        }

        $previous = libxml_use_internal_errors(true);
        $doc = new \DOMDocument();
        $wrapped = '<?xml encoding="utf-8"?><div id="root">'.$html.'</div>';
        $doc->loadHTML($wrapped, LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $root = $doc->getElementById('root');
        if (! $root) {
            return strip_tags($html, '<'.implode('><', self::ALLOWED_TAGS).'>');
        }

        self::scrubNode($root);

        $out = '';
        foreach ($root->childNodes as $child) {
            $out .= $doc->saveHTML($child);
        }

        return trim($out);
    }

    public static function toPlainText(string $html): string
    {
        $text = html_entity_decode(strip_tags(str_replace(['<br>', '<br/>', '<br />', '</p>'], "\n", $html)), ENT_QUOTES | ENT_HTML5, 'UTF-8');

        return trim(preg_replace("/[ \t]+\n/", "\n", $text) ?? $text);
    }

    private static function scrubNode(\DOMNode $node): void
    {
        if ($node instanceof \DOMElement) {
            $tag = strtolower($node->tagName);
            if (! in_array($tag, self::ALLOWED_TAGS, true) && $tag !== 'div') {
                $parent = $node->parentNode;
                if ($parent) {
                    while ($node->firstChild) {
                        $parent->insertBefore($node->firstChild, $node);
                    }
                    $parent->removeChild($node);
                }

                return;
            }

            if ($tag === 'a') {
                $href = $node->getAttribute('href');
                $safe = self::safeHref($href);
                $attrs = [];
                foreach (iterator_to_array($node->attributes ?? []) as $attr) {
                    $attrs[] = $attr->name;
                }
                foreach ($attrs as $name) {
                    $node->removeAttribute($name);
                }
                if ($safe) {
                    $node->setAttribute('href', $safe);
                    $node->setAttribute('target', '_blank');
                    $node->setAttribute('rel', 'noopener noreferrer nofollow');
                }
            } else {
                $attrs = [];
                foreach (iterator_to_array($node->attributes ?? []) as $attr) {
                    $attrs[] = $attr->name;
                }
                foreach ($attrs as $name) {
                    if ($name !== 'class') {
                        $node->removeAttribute($name);
                    }
                }
            }
        }

        $children = [];
        foreach ($node->childNodes as $child) {
            $children[] = $child;
        }
        foreach ($children as $child) {
            self::scrubNode($child);
        }
    }

    private static function safeHref(string $href): ?string
    {
        $href = trim($href);
        if ($href === '') {
            return null;
        }
        if (preg_match('#^(https?://|mailto:)#i', $href) !== 1) {
            return null;
        }

        return $href;
    }
}
