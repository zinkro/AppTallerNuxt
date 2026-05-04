import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FormFieldRadio from '../../../components/form/FormFieldRadio.vue'

const options = [
  { label: 'Option A', value: 'a' },
  { label: 'Option B', value: 'b' },
  { label: 'Option C', value: 'c' },
]

describe('FormFieldRadio', () => {
  it('renders all radio options from options array', () => {
    const wrapper = mount(FormFieldRadio, {
      props: { modelValue: '', label: 'Pick one', options },
    })
    const inputs = wrapper.findAll('input[type="radio"]')
    expect(inputs).toHaveLength(3)
    expect(wrapper.text()).toContain('Option A')
    expect(wrapper.text()).toContain('Option B')
    expect(wrapper.text()).toContain('Option C')
  })

  it('emits update:modelValue with selected value', async () => {
    const wrapper = mount(FormFieldRadio, {
      props: { modelValue: '', label: 'Pick one', options },
    })
    await wrapper.findAll('input[type="radio"]')[1].setValue('b')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['b'])
  })

  it('marks the matching option as checked', () => {
    const wrapper = mount(FormFieldRadio, {
      props: { modelValue: 'b', label: 'Pick one', options },
    })
    const inputs = wrapper.findAll('input[type="radio"]')
    expect((inputs[1].element as HTMLInputElement).checked).toBe(true)
    expect((inputs[0].element as HTMLInputElement).checked).toBe(false)
  })

  it('displays validation error when error prop is set', () => {
    const wrapper = mount(FormFieldRadio, {
      props: { modelValue: '', label: 'Pick one', options, error: 'Select one' },
    })
    expect(wrapper.find('.text-error').text()).toBe('Select one')
  })

  it('renders the group label', () => {
    const wrapper = mount(FormFieldRadio, {
      props: { modelValue: '', label: 'Choose option', options },
    })
    expect(wrapper.find('legend').text()).toBe('Choose option')
  })
})
