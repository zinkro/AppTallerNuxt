import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import PhotoUpload from '../../../components/form/PhotoUpload.vue'

// Mock FileReader
class MockFileReader {
  result: string | null = null
  onload: (() => void) | null = null
  readAsDataURL(file: File) {
    this.result = `data:${file.type};base64,mockdata`
    if (this.onload) this.onload()
  }
}
vi.stubGlobal('FileReader', MockFileReader)

function makeFile(name: string, type: string, size = 1000): File {
  const blob = new Blob(['x'.repeat(size)], { type })
  return new File([blob], name, { type })
}

describe('PhotoUpload', () => {
  it('renders file input element', () => {
    const wrapper = mount(PhotoUpload, { props: { modelValue: null } })
    expect(wrapper.find('input[type="file"]').exists()).toBe(true)
  })

  it('accepts JPG file and shows preview', async () => {
    const wrapper = mount(PhotoUpload, { props: { modelValue: null } })
    const file = makeFile('photo.jpg', 'image/jpeg')
    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    expect(wrapper.find('img').exists()).toBe(true)
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe(file)
  })

  it('accepts PNG file and shows preview', async () => {
    const wrapper = mount(PhotoUpload, { props: { modelValue: null } })
    const file = makeFile('photo.png', 'image/png')
    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    expect(wrapper.find('img').exists()).toBe(true)
  })

  it('rejects non-image files and shows error', async () => {
    const wrapper = mount(PhotoUpload, { props: { modelValue: null } })
    const file = makeFile('doc.pdf', 'application/pdf')
    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    expect(wrapper.find('.text-error').text()).toContain('JPG/PNG')
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('rejects files larger than maxSize and shows error', async () => {
    const wrapper = mount(PhotoUpload, {
      props: { modelValue: null, maxSize: 500 },
    })
    const file = makeFile('big.jpg', 'image/jpeg', 1000)
    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    expect(wrapper.find('.text-error').text()).toContain('large')
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('remove button clears file and preview', async () => {
    const wrapper = mount(PhotoUpload, { props: { modelValue: null } })
    const file = makeFile('photo.jpg', 'image/jpeg')
    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    expect(wrapper.find('img').exists()).toBe(true)
    await wrapper.find('.photo-upload__remove').trigger('click')
    expect(wrapper.find('img').exists()).toBe(false)
    const emits = wrapper.emitted('update:modelValue')!
    expect(emits[emits.length - 1][0]).toBeUndefined()
  })

  it('file input accepts only image/jpeg and image/png', () => {
    const wrapper = mount(PhotoUpload, { props: { modelValue: null } })
    const input = wrapper.find('input[type="file"]')
    expect(input.attributes('accept')).toContain('image/jpeg')
    expect(input.attributes('accept')).toContain('image/png')
  })

  it('emits undefined when file is removed', async () => {
    const wrapper = mount(PhotoUpload, { props: { modelValue: null } })
    const file = makeFile('photo.jpg', 'image/jpeg')
    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    await wrapper.find('.photo-upload__remove').trigger('click')
    const emits = wrapper.emitted('update:modelValue')!
    expect(emits[emits.length - 1][0]).toBeUndefined()
  })
})
