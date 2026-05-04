import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FormFieldRange from '../../../components/form/FormFieldRange.vue'

describe('FormFieldRange', () => {
  it('renders range slider with label', () => {
    const wrapper = mount(FormFieldRange, {
      props: { modelValue: 5, label: 'Intensity' },
    })
    expect(wrapper.find('label').text()).toContain('Intensity')
    expect(wrapper.find('input[type="range"]').exists()).toBe(true)
  })

  it('emits update:modelValue when slider moves', async () => {
    const wrapper = mount(FormFieldRange, {
      props: { modelValue: 3, label: 'Intensity' },
    })
    await wrapper.find('input[type="range"]').setValue('7')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([7])
  })

  it('displays current value', () => {
    const wrapper = mount(FormFieldRange, {
      props: { modelValue: 6, label: 'Intensity' },
    })
    expect(wrapper.find('.range-value').text()).toBe('6')
  })

  it('displays validation error when error prop is set', () => {
    const wrapper = mount(FormFieldRange, {
      props: { modelValue: 0, label: 'Intensity', error: 'Value required' },
    })
    expect(wrapper.find('.text-error').text()).toBe('Value required')
  })

  it('uses 0–10 range by default', () => {
    const wrapper = mount(FormFieldRange, {
      props: { modelValue: 5, label: 'Intensity' },
    })
    const input = wrapper.find('input[type="range"]')
    expect(input.attributes('min')).toBe('0')
    expect(input.attributes('max')).toBe('10')
  })
})
