from setuptools import setup

package_name = 'agentic_navigation'

setup(
    name=package_name,
    version='0.1.0',
    packages=[package_name],
    data_files=[
        ('share/ament_index/resource_index/packages',
            ['resource/' + package_name]),
        ('share/' + package_name, ['package.xml']),
    ],
    install_requires=['setuptools'],
    zip_safe=True,
    maintainer='Ahmed',
    maintainer_email='ah627@example.com',
    description='Agentic AI layer for natural language command interpretation and multi-step task planning',
    license='MIT',
    tests_require=['pytest'],
    entry_points={
        'console_scripts': [
            'agentic_navigator = agentic_navigation.agentic_navigator:main',
        ],
    },
)
