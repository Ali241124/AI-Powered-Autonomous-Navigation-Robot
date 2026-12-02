from setuptools import setup

package_name = 'navigation_dashboard'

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
    description='Web-based dashboard for monitoring robot navigation status and sending commands',
    license='MIT',
    tests_require=['pytest'],
    entry_points={
        'console_scripts': [
            'dashboard_server = navigation_dashboard.dashboard_server:main',
        ],
    },
)
