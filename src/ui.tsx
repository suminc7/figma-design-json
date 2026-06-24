import {
  Bold,
  Button,
  Checkbox,
  Columns,
  Container,
  Muted,
  render,
  Text,
  VerticalSpace
} from '@create-figma-plugin/ui'
import { emit, on } from '@create-figma-plugin/utilities'
import { h, JSX } from 'preact'
import { useCallback, useEffect, useState } from 'preact/hooks'

import {
  DownloadHandler,
  ExportHandler,
  ExportResultHandler,
  InitHandler
} from './types'

function copyToClipboard(value: string): void {
  const textarea = document.createElement('textarea')
  textarea.value = value
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  document.execCommand('copy')
  document.body.removeChild(textarea)
}

function downloadJson(value: string, filename: string): void {
  const blob = new Blob([value], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

function Plugin(): JSX.Element {
  const [json, setJson] = useState('')
  const [filename, setFilename] = useState('figma-design.json')
  const [expandInstances, setExpandInstances] = useState(true)
  const [copied, setCopied] = useState(false)

  // Receive the current selection's JSON (auto-pushed by main on open and on
  // every selection change), plus the suggested filename.
  useEffect(function () {
    return on<ExportResultHandler>('EXPORT_RESULT', function (result) {
      setJson(result.json)
      if (result.filename !== '') {
        setFilename(result.filename)
      }
      setCopied(false)
    })
  }, [])

  // On mount: announce readiness so main pushes the JSON.
  useEffect(function () {
    console.log('[DS JSON] UI mounted -> emit INIT')
    emit<InitHandler>('INIT')
  }, [])

  // Dev-Mode codegen "Save" flow (legacy hidden-download path; kept harmless).
  useEffect(function () {
    return on<DownloadHandler>('DOWNLOAD', function (result) {
      downloadJson(result.json, result.filename)
    })
  }, [])

  const handleExpandChange = useCallback(function (value: boolean) {
    setExpandInstances(value)
    emit<ExportHandler>('EXPORT', { expandInstances: value })
  }, [])

  const handleCopy = useCallback(
    function () {
      if (json === '') {
        return
      }
      copyToClipboard(json)
      setCopied(true)
    },
    [json]
  )

  const handleSave = useCallback(
    function () {
      if (json === '') {
        return
      }
      downloadJson(json, filename)
    },
    [json, filename]
  )

  return (
    <Container space="medium">
      <VerticalSpace space="medium" />
      <Text>
        <Bold>DS JSON Export</Bold>
      </Text>
      <VerticalSpace space="small" />
      <Checkbox onValueChange={handleExpandChange} value={expandInstances}>
        <Text>컴포넌트 인스턴스 내부도 펼치기</Text>
      </Checkbox>
      <VerticalSpace space="small" />
      <textarea
        readOnly
        value={json}
        spellcheck={false}
        placeholder="노드를 선택하면 JSON이 표시됩니다."
        style={{
          width: '100%',
          height: '320px',
          boxSizing: 'border-box',
          resize: 'vertical',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
          fontSize: '11px',
          lineHeight: '1.4',
          padding: '8px',
          border: '1px solid var(--figma-color-border, #e6e6e6)',
          borderRadius: '4px',
          background: 'var(--figma-color-bg, #ffffff)',
          color: 'var(--figma-color-text, #000000)'
        }}
      />
      <VerticalSpace space="small" />
      <Columns space="small">
        <Button
          fullWidth
          secondary
          disabled={json === ''}
          onClick={handleCopy}
        >
          {copied === true ? '복사됨!' : '클립보드 복사'}
        </Button>
        <Button fullWidth disabled={json === ''} onClick={handleSave}>
          JSON 저장 (.json)
        </Button>
      </Columns>
      <VerticalSpace space="extraSmall" />
      <Text>
        <Muted>{filename}</Muted>
      </Text>
      <VerticalSpace space="medium" />
    </Container>
  )
}

export default render(Plugin)
